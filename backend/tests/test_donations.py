import hashlib
import hmac
import json
import time

import pytest

from app.models import Donation


@pytest.fixture
def donation(db):
    row = Donation(
        donor_name="Meera",
        donor_email="meera@example.com",
        amount_cents=5100,
        stripe_session_id="cs_1",
    )
    db.add(row)
    db.commit()
    return row


def deliver(client, event_type, obj, secret="whsec_test"):
    """Post a webhook signed the way Stripe signs it."""
    payload = json.dumps(
        {"id": "evt_1", "object": "event", "type": event_type, "data": {"object": obj}}
    )
    stamp = int(time.time())
    signature = hmac.new(secret.encode(), f"{stamp}.{payload}".encode(), hashlib.sha256)
    headers = {"stripe-signature": f"t={stamp},v1={signature.hexdigest()}"}
    return client.post("/api/donations/webhook", content=payload, headers=headers)


def session(**changes):
    return {
        "id": "cs_1",
        "object": "checkout.session",
        "payment_status": "paid",
        "payment_intent": "pi_1",
        "amount_total": 5100,
        **changes,
    }


def test_payment_is_recorded_once_with_one_receipt(visitor, admin, donation, outbox):
    for _ in range(2):
        assert deliver(visitor, "checkout.session.completed", session()).status_code == 200
    summary = admin.get("/api/donations").json()
    assert (summary["total_paid_cents"], summary["paid_count"]) == (5100, 1)
    receipts = [m for m in outbox if m["to"] == "meera@example.com"]
    assert len(receipts) == 1
    assert "$51.00" in receipts[0]["body"] and "00-0000000" in receipts[0]["body"]


def test_forged_confirmation_is_refused(visitor, db, donation):
    forged = deliver(visitor, "checkout.session.completed", session(), secret="whsec_wrong")
    assert forged.status_code == 400
    db.refresh(donation)
    assert donation.status == "pending"


def test_unpaid_checkout_is_not_counted(visitor, admin, donation):
    deliver(visitor, "checkout.session.completed", session(payment_status="unpaid"))
    assert admin.get("/api/donations").json()["paid_count"] == 0


def test_refund_is_removed_from_the_total(visitor, admin, donation):
    deliver(visitor, "checkout.session.completed", session())
    charge = {"id": "ch_1", "object": "charge", "refunded": True, "payment_intent": "pi_1"}
    assert deliver(visitor, "charge.refunded", charge).status_code == 200
    summary = admin.get("/api/donations").json()
    assert summary["total_paid_cents"] == 0
    assert summary["donations"][0]["status"] == "refunded"


def test_donation_list_is_private(visitor, member):
    assert visitor.get("/api/donations").status_code == 401
    assert member.get("/api/donations").status_code == 403


@pytest.mark.parametrize("amount", [0, -500, 99, 2_500_001])
def test_unreasonable_amounts_are_refused(visitor, amount):
    data = {"donor_name": "Meera", "donor_email": "meera@example.com", "amount_cents": amount}
    assert visitor.post("/api/donations/checkout", json=data).status_code == 422
