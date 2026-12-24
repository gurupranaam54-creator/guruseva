import logging
from datetime import timedelta

import stripe
from fastapi import APIRouter, BackgroundTasks, HTTPException, Request, status
from fastapi.concurrency import run_in_threadpool
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.db import Db, SessionLocal
from app.core.email import send_email
from app.core.security import normalize_email, now, throttle
from app.deps import Admin, OptionalUser
from app.models import Donation, DonationStatus
from app.schemas import CheckoutOut, DonationIn, DonationOut, DonationSummary, Message

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/donations", tags=["donations"])
settings = get_settings()


def require_enabled() -> None:
    if not settings.donations_enabled:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, "Donations are not open yet. Please check back."
        )


@router.post("/checkout")
def start_checkout(data: DonationIn, db: Db, user: OptionalUser) -> CheckoutOut:
    """Create a donation and hand over to Stripe's page. Card details never reach us."""
    require_enabled()
    email = normalize_email(data.donor_email)
    throttle(db, f"donate:{email}", limit=10, window=timedelta(hours=1))
    donation = Donation(
        user_id=user.id if user else None,
        donor_name=data.donor_name,
        donor_email=email,
        amount_cents=data.amount_cents,
    )
    db.add(donation)
    db.commit()

    client = stripe.StripeClient(settings.stripe_secret_key.get_secret_value())
    try:
        session = client.v1.checkout.sessions.create(
            params={
                "mode": "payment",
                "submit_type": "donate",
                "customer_email": email,
                "client_reference_id": str(donation.id),
                "line_items": [
                    {
                        "quantity": 1,
                        "price_data": {
                            "currency": donation.currency,
                            "unit_amount": donation.amount_cents,
                            "product_data": {
                                "name": f"Donation to {settings.nonprofit_legal_name}"
                            },
                        },
                    }
                ],
                "success_url": f"{settings.site_url}/donate/thank-you",
                "cancel_url": f"{settings.site_url}/donate",
            },
            options={"idempotency_key": str(donation.id)},
        )
    except stripe.StripeError as error:
        logger.exception("Stripe refused to start checkout for donation %s", donation.id)
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY, "We could not reach the payment page. Please try again."
        ) from error
    donation.stripe_session_id = session.id
    db.commit()
    return CheckoutOut(checkout_url=session.url)


@router.post("/webhook", include_in_schema=False)
async def stripe_webhook(request: Request, tasks: BackgroundTasks) -> Message:
    """Stripe confirms payments here. This is the only place a donation becomes paid."""
    require_enabled()
    payload = await request.body()
    try:
        event = stripe.Webhook.construct_event(
            payload,
            request.headers.get("stripe-signature", ""),
            settings.stripe_webhook_secret.get_secret_value(),
        )
    except (ValueError, stripe.SignatureVerificationError) as error:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid signature.") from error
    await run_in_threadpool(handle_event, event.type, event.data.object, tasks)
    return Message(message="ok")


def handle_event(event_type: str, obj, tasks: BackgroundTasks) -> None:
    with SessionLocal() as db:
        if event_type in (
            "checkout.session.completed",
            "checkout.session.async_payment_succeeded",
        ):
            if obj.payment_status == "paid":
                mark_paid(db, tasks, obj.id, obj.payment_intent, obj.amount_total)
        elif event_type in ("checkout.session.expired", "checkout.session.async_payment_failed"):
            donation = find_by_session(db, obj.id)
            if donation and donation.status == DonationStatus.PENDING:
                donation.status = DonationStatus.EXPIRED
        elif event_type == "charge.refunded" and obj.refunded:
            donation = db.scalar(
                select(Donation).where(Donation.stripe_payment_intent_id == obj.payment_intent)
            )
            if donation:
                donation.status = DonationStatus.REFUNDED
        db.commit()


def find_by_session(db: Session, session_id: str) -> Donation | None:
    return db.scalar(
        select(Donation).where(Donation.stripe_session_id == session_id).with_for_update()
    )


def mark_paid(
    db: Session, tasks: BackgroundTasks, session_id: str, payment_intent: str, amount: int
) -> None:
    donation = find_by_session(db, session_id)
    if donation is None:
        logger.error("Stripe reported a payment for unknown session %s", session_id)
        return
    if donation.status in (DonationStatus.PAID, DonationStatus.REFUNDED):
        return  # Stripe may deliver the same event more than once.
    donation.status = DonationStatus.PAID
    donation.stripe_payment_intent_id = payment_intent
    donation.amount_cents = amount
    donation.paid_at = now()
    tasks.add_task(
        send_email,
        donation.donor_email,
        "Thank you for your donation",
        f"Jai Guruji {donation.donor_name},\n\n"
        f"{settings.nonprofit_legal_name} (EIN {settings.nonprofit_ein}) received your donation "
        f"of ${amount / 100:,.2f} on {donation.paid_at:%B %-d, %Y}.\n\n"
        "No goods or services were provided in exchange for this donation. "
        "Please keep this email for your tax records.",
    )


@router.get("")
def list_donations(db: Db, admin: Admin) -> DonationSummary:
    total, count = db.execute(
        select(func.coalesce(func.sum(Donation.amount_cents), 0), func.count()).where(
            Donation.status == DonationStatus.PAID
        )
    ).one()
    donations = db.scalars(
        select(Donation)
        .where(Donation.status.in_([DonationStatus.PAID, DonationStatus.REFUNDED]))
        .order_by(Donation.created_at.desc())
        .limit(200)
    )
    return DonationSummary(
        total_paid_cents=total,
        paid_count=count,
        donations=[DonationOut.model_validate(donation) for donation in donations],
    )
