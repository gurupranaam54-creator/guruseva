import uuid
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.db import Db
from app.core.security import now
from app.deps import Admin, Member, OptionalUser, is_admin, is_member
from app.models import (
    Event,
    ReviewStatus,
    Rsvp,
    SevaNeed,
    SevaSignup,
    User,
)
from app.schemas import (
    EventCreateIn,
    EventIn,
    EventOut,
    RsvpIn,
    SevaNeedIn,
    SevaNeedOut,
    SevaSignupIn,
)

router = APIRouter(tags=["events"])

PACIFIC = ZoneInfo("America/Los_Angeles")
WITH_DETAILS = (
    selectinload(Event.host),
    selectinload(Event.rsvps),
    selectinload(Event.seva_needs).selectinload(SevaNeed.signups).selectinload(SevaSignup.user),
)


def event_out(event: Event, viewer: User | None) -> EventOut:
    member = is_member(viewer)
    viewer_id = viewer.id if viewer else None
    mine = next((r for r in event.rsvps if r.user_id == viewer_id), None)
    private = (
        {
            "venue": event.venue,
            "address": event.address,
            "parking_notes": event.parking_notes,
            "meeting_url": event.meeting_url,
        }
        if member
        else {}
    )
    return EventOut(
        id=event.id,
        kind=event.kind,
        format=event.format,
        title=event.title,
        description=event.description,
        starts_at=event.starts_at,
        ends_at=event.ends_at,
        capacity=event.capacity,
        cancelled=event.cancelled_at is not None,
        status=event.status,
        host_name=event.host.full_name if member and event.host else None,
        attending_count=sum(r.party_size for r in event.rsvps),
        my_party_size=mine.party_size if mine else None,
        can_manage=is_admin(viewer) or (member and event.host_id == viewer_id),
        details_visible=member,
        seva_needs=[
            SevaNeedOut(
                id=need.id,
                title=need.title,
                details=need.details,
                people_needed=need.people_needed,
                people_signed_up=len(need.signups),
                signed_up=any(s.user_id == viewer_id for s in need.signups),
                volunteers=[s.user.full_name for s in need.signups] if member else [],
            )
            for need in event.seva_needs
        ],
        **private,
    )


def load_event(db: Session, event_id: uuid.UUID, viewer: User | None) -> Event:
    """Fetch an event the viewer may see. Unapproved ones look like they do not exist."""
    event = db.scalar(
        select(Event)
        .where(Event.id == event_id)
        .options(*WITH_DETAILS)
        .execution_options(populate_existing=True)
    )
    visible = event is not None and (
        event.status == ReviewStatus.APPROVED
        or is_admin(viewer)
        or (is_member(viewer) and event.host_id == viewer.id)
    )
    if not visible:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Event not found.")
    return event


def lock_open_event(db: Session, event_id: uuid.UUID) -> Event:
    """Lock the event so two people cannot take the last place at the same time."""
    event = db.scalar(
        select(Event)
        .where(Event.id == event_id, Event.status == ReviewStatus.APPROVED)
        .with_for_update()
    )
    if event is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Event not found.")
    if event.cancelled_at is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "This event has been cancelled.")
    if event.ends_at < now():
        raise HTTPException(status.HTTP_409_CONFLICT, "This event has already ended.")
    return event


def weeks_later(moment: datetime, weeks: int) -> datetime:
    """Same Portland clock time N weeks on, even when daylight saving changes."""
    return moment.astimezone(PACIFIC) + timedelta(weeks=weeks)


def build_needs(needs: list[SevaNeedIn]) -> list[SevaNeed]:
    return [SevaNeed(**need.model_dump()) for need in needs]


def event_fields(data: EventIn) -> dict:
    fields = data.model_dump(exclude={"seva_needs", "repeat_weeks", "meeting_url"})
    for key in ("venue", "address", "parking_notes"):
        fields[key] = fields[key] or None
    fields["meeting_url"] = str(data.meeting_url) if data.meeting_url else None
    return fields


@router.get("/events")
def list_events(db: Db, viewer: OptionalUser, past: bool = False) -> list[EventOut]:
    query = select(Event).options(*WITH_DETAILS)
    if is_member(viewer):
        query = query.where(or_(Event.status == ReviewStatus.APPROVED, Event.host_id == viewer.id))
    else:
        query = query.where(Event.status == ReviewStatus.APPROVED)
    if past:
        query = query.where(Event.ends_at < now()).order_by(Event.starts_at.desc())
    else:
        query = query.where(Event.ends_at >= now()).order_by(Event.starts_at)
    return [event_out(event, viewer) for event in db.scalars(query.limit(60))]


@router.get("/events/{event_id}")
def get_event(event_id: uuid.UUID, db: Db, viewer: OptionalUser) -> EventOut:
    return event_out(load_event(db, event_id, viewer), viewer)


@router.post("/events", status_code=status.HTTP_201_CREATED)
def create_event(data: EventCreateIn, db: Db, member: Member) -> list[EventOut]:
    if data.starts_at < now():
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, "The start time must be in the future."
        )
    admin = is_admin(member)
    if data.repeat_weeks > 1 and not admin:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only an admin can create a series.")
    events = []
    for week in range(data.repeat_weeks):
        event = Event(**event_fields(data), host_id=member.id)
        event.starts_at = weeks_later(data.starts_at, week)
        event.ends_at = weeks_later(data.ends_at, week)
        event.seva_needs = build_needs(data.seva_needs)
        if admin:
            event.status = ReviewStatus.APPROVED
            event.reviewed_at = now()
            event.reviewed_by_id = member.id
        events.append(event)
    db.add_all(events)
    db.commit()
    return [event_out(load_event(db, event.id, member), member) for event in events]


@router.put("/events/{event_id}")
def update_event(event_id: uuid.UUID, data: EventIn, db: Db, admin: Admin) -> EventOut:
    """Update the details. Seva needs are added and removed separately, so that
    editing an event never discards existing sign-ups."""
    event = load_event(db, event_id, admin)
    for key, value in event_fields(data).items():
        setattr(event, key, value)
    db.commit()
    return event_out(load_event(db, event_id, admin), admin)


@router.post("/events/{event_id}/cancel")
def cancel_event(event_id: uuid.UUID, db: Db, member: Member) -> EventOut:
    event = load_event(db, event_id, member)
    if not is_admin(member) and event.host_id != member.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only the host or an admin can cancel.")
    event.cancelled_at = event.cancelled_at or now()
    db.commit()
    return event_out(load_event(db, event_id, member), member)


@router.put("/events/{event_id}/rsvp")
def set_rsvp(event_id: uuid.UUID, data: RsvpIn, db: Db, member: Member) -> EventOut:
    event = lock_open_event(db, event_id)
    others = db.scalar(
        select(func.coalesce(func.sum(Rsvp.party_size), 0)).where(
            Rsvp.event_id == event_id, Rsvp.user_id != member.id
        )
    )
    if event.capacity is not None and others + data.party_size > event.capacity:
        left = max(event.capacity - others, 0)
        raise HTTPException(status.HTTP_409_CONFLICT, f"Only {left} places are left.")
    rsvp = db.scalar(select(Rsvp).where(Rsvp.event_id == event_id, Rsvp.user_id == member.id))
    if rsvp is None:
        db.add(Rsvp(event_id=event_id, user_id=member.id, party_size=data.party_size))
    else:
        rsvp.party_size = data.party_size
    db.commit()
    return event_out(load_event(db, event_id, member), member)


@router.delete("/events/{event_id}/rsvp")
def remove_rsvp(event_id: uuid.UUID, db: Db, member: Member) -> EventOut:
    rsvp = db.scalar(select(Rsvp).where(Rsvp.event_id == event_id, Rsvp.user_id == member.id))
    if rsvp is not None:
        db.delete(rsvp)
        db.commit()
    return event_out(load_event(db, event_id, member), member)


@router.post("/events/{event_id}/seva", status_code=status.HTTP_201_CREATED)
def add_seva_need(event_id: uuid.UUID, data: SevaNeedIn, db: Db, member: Member) -> EventOut:
    event = load_event(db, event_id, member)
    if not is_admin(member) and event.host_id != member.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only the host or an admin can add seva.")
    db.add(SevaNeed(event_id=event_id, **data.model_dump()))
    db.commit()
    return event_out(load_event(db, event_id, member), member)


def find_need(db: Session, need_id: uuid.UUID) -> SevaNeed:
    need = db.get(SevaNeed, need_id)
    if need is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Seva not found.")
    return need


@router.delete("/seva/{need_id}")
def remove_seva_need(need_id: uuid.UUID, db: Db, admin: Admin) -> EventOut:
    need = find_need(db, need_id)
    event_id = need.event_id
    db.delete(need)
    db.commit()
    return event_out(load_event(db, event_id, admin), admin)


@router.put("/seva/{need_id}/signup")
def sign_up_for_seva(need_id: uuid.UUID, data: SevaSignupIn, db: Db, member: Member) -> EventOut:
    need = find_need(db, need_id)
    lock_open_event(db, need.event_id)
    signups = db.scalars(select(SevaSignup).where(SevaSignup.need_id == need_id)).all()
    mine = next((s for s in signups if s.user_id == member.id), None)
    if mine is not None:
        mine.note = data.note
    elif len(signups) >= need.people_needed:
        raise HTTPException(status.HTTP_409_CONFLICT, "This seva is already full. Thank you!")
    else:
        db.add(SevaSignup(need_id=need_id, user_id=member.id, note=data.note))
    db.commit()
    return event_out(load_event(db, need.event_id, member), member)


@router.delete("/seva/{need_id}/signup")
def withdraw_from_seva(need_id: uuid.UUID, db: Db, member: Member) -> EventOut:
    need = find_need(db, need_id)
    signup = db.scalar(
        select(SevaSignup).where(SevaSignup.need_id == need_id, SevaSignup.user_id == member.id)
    )
    if signup is not None:
        db.delete(signup)
        db.commit()
    return event_out(load_event(db, need.event_id, member), member)
