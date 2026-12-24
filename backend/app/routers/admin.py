import uuid
from typing import Literal

from fastapi import APIRouter, BackgroundTasks, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.db import Db
from app.core.email import send_email
from app.core.security import end_all_sessions, now
from app.deps import Admin
from app.models import (
    Event,
    MemberStatus,
    PrayerRequest,
    Reflection,
    ReviewStatus,
    User,
)
from app.routers.events import PACIFIC
from app.schemas import MemberUpdateIn, ReviewDecisionIn, ReviewItem, UserOut

router = APIRouter(prefix="/admin", tags=["admin"])

REVIEWABLE = {"event": Event, "prayer": PrayerRequest, "reflection": Reflection}


@router.get("/members")
def list_members(db: Db, admin: Admin) -> list[UserOut]:
    # People who have not confirmed their email are not ready for review.
    members = db.scalars(
        select(User).where(User.email_verified_at.is_not(None)).order_by(User.full_name)
    )
    return [UserOut.model_validate(member) for member in members]


@router.patch("/members/{user_id}")
def update_member(
    user_id: uuid.UUID, data: MemberUpdateIn, db: Db, admin: Admin, tasks: BackgroundTasks
) -> UserOut:
    if user_id == admin.id:
        # Guarantees the Sangat can never be left without an admin.
        raise HTTPException(status.HTTP_409_CONFLICT, "You cannot change your own access.")
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Member not found.")

    if data.status is not None and data.status != user.status:
        user.status = data.status
        if data.status == MemberStatus.APPROVED:
            tasks.add_task(
                send_email,
                user.email,
                "Welcome to the Sangat",
                f"Jai Guruji {user.full_name},\n\nYour membership has been approved.\n"
                f"Sign in here: {get_settings().site_url}/login",
            )
        elif data.status == MemberStatus.SUSPENDED:
            end_all_sessions(db, user)
    if data.role is not None:
        user.role = data.role
    db.commit()
    return UserOut.model_validate(user)


@router.get("/review")
def review_queue(db: Db, admin: Admin) -> list[ReviewItem]:
    items: list[ReviewItem] = []

    events = select(Event).where(Event.status == ReviewStatus.PENDING)
    for event in db.scalars(events.options(selectinload(Event.host))):
        when = event.starts_at.astimezone(PACIFIC).strftime("%a %b %-d, %-I:%M %p")
        where = event.address or event.venue or "Online"
        items.append(
            ReviewItem(
                type="event",
                id=event.id,
                title=event.title,
                body=event.description,
                author_name=event.host.full_name if event.host else None,
                detail=f"{when} · {where}",
                created_at=event.created_at,
            )
        )

    prayers = select(PrayerRequest).where(PrayerRequest.status == ReviewStatus.PENDING)
    for prayer in db.scalars(prayers.options(selectinload(PrayerRequest.author))):
        items.append(
            ReviewItem(
                type="prayer",
                id=prayer.id,
                title=prayer.title,
                body=prayer.body,
                author_name=prayer.author.full_name,
                detail="Name hidden from members" if prayer.is_anonymous else "Name shown",
                created_at=prayer.created_at,
            )
        )

    reflections = select(Reflection).where(Reflection.status == ReviewStatus.PENDING)
    for reflection in db.scalars(reflections.options(selectinload(Reflection.author))):
        items.append(
            ReviewItem(
                type="reflection",
                id=reflection.id,
                title=reflection.title,
                body=reflection.body,
                author_name=reflection.author.full_name,
                detail=f"Visible to: {reflection.visibility.value}",
                created_at=reflection.created_at,
            )
        )

    return sorted(items, key=lambda item: item.created_at)


@router.post("/review/{item_type}/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def decide(
    item_type: Literal["event", "prayer", "reflection"],
    item_id: uuid.UUID,
    data: ReviewDecisionIn,
    db: Db,
    admin: Admin,
) -> Response:
    item = db.get(REVIEWABLE[item_type], item_id)
    if item is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "This item was removed.")
    item.status = ReviewStatus(data.decision)
    item.reviewed_at = now()
    item.reviewed_by_id = admin.id
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
