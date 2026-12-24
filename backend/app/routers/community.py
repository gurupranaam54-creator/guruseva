"""Prayer requests, reflections, songs, announcements and readings."""

import uuid

from fastapi import APIRouter, BackgroundTasks, HTTPException, Response, status
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.core.config import get_settings
from app.core.db import Db
from app.core.email import send_to_many
from app.core.security import now
from app.deps import Admin, Member, OptionalUser, is_admin, is_member
from app.models import (
    Announcement,
    MemberStatus,
    PrayerOffering,
    PrayerRequest,
    Reading,
    Reflection,
    ReviewStatus,
    Song,
    User,
    Visibility,
)
from app.schemas import (
    AnnouncementIn,
    AnnouncementOut,
    PrayerIn,
    PrayerOut,
    ReadingOut,
    ReflectionIn,
    ReflectionOut,
    SongIn,
    SongOut,
)
from app.song_links import parse_song_link

router = APIRouter(tags=["community"])


def approve_if_admin(item: PrayerRequest | Reflection, author: User) -> None:
    if is_admin(author):
        item.status = ReviewStatus.APPROVED
        item.reviewed_at = now()
        item.reviewed_by_id = author.id


def delete_own(db: Session, item: PrayerRequest | Reflection | None, user: User) -> Response:
    if item is None or (item.author_id != user.id and not is_admin(user)):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Not found.")
    db.delete(item)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --- Prayers ----------------------------------------------------------------


def prayer_out(prayer: PrayerRequest, viewer: User) -> PrayerOut:
    mine = prayer.author_id == viewer.id
    return PrayerOut(
        id=prayer.id,
        title=prayer.title,
        body=prayer.body,
        author_name=None if prayer.is_anonymous and not mine else prayer.author.full_name,
        is_anonymous=prayer.is_anonymous,
        is_mine=mine,
        status=prayer.status,
        prayed_count=len(prayer.offerings),
        i_prayed=any(o.user_id == viewer.id for o in prayer.offerings),
        created_at=prayer.created_at,
    )


@router.get("/prayers")
def list_prayers(db: Db, member: Member) -> list[PrayerOut]:
    prayers = db.scalars(
        select(PrayerRequest)
        .where(
            or_(
                PrayerRequest.status == ReviewStatus.APPROVED,
                PrayerRequest.author_id == member.id,
            )
        )
        .options(selectinload(PrayerRequest.author), selectinload(PrayerRequest.offerings))
        .order_by(PrayerRequest.created_at.desc())
        .limit(100)
    )
    return [prayer_out(prayer, member) for prayer in prayers]


@router.post("/prayers", status_code=status.HTTP_201_CREATED)
def create_prayer(data: PrayerIn, db: Db, member: Member) -> PrayerOut:
    prayer = PrayerRequest(**data.model_dump(), author_id=member.id)
    approve_if_admin(prayer, member)
    db.add(prayer)
    db.commit()
    return prayer_out(prayer, member)


@router.put("/prayers/{prayer_id}/offering")
def offer_prayer(prayer_id: uuid.UUID, db: Db, member: Member) -> PrayerOut:
    prayer = db.get(PrayerRequest, prayer_id)
    if prayer is None or prayer.status != ReviewStatus.APPROVED:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Prayer request not found.")
    db.add(PrayerOffering(prayer_id=prayer_id, user_id=member.id))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()  # They already prayed; pressing twice is harmless.
    db.refresh(prayer)
    return prayer_out(prayer, member)


@router.delete("/prayers/{prayer_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_prayer(prayer_id: uuid.UUID, db: Db, member: Member) -> Response:
    return delete_own(db, db.get(PrayerRequest, prayer_id), member)


# --- Reflections ------------------------------------------------------------


def reflection_out(reflection: Reflection, viewer: User | None) -> ReflectionOut:
    return ReflectionOut(
        id=reflection.id,
        title=reflection.title,
        body=reflection.body,
        author_name=reflection.author.full_name,
        visibility=reflection.visibility,
        is_mine=viewer is not None and reflection.author_id == viewer.id,
        status=reflection.status,
        created_at=reflection.created_at,
    )


@router.get("/reflections")
def list_reflections(db: Db, viewer: OptionalUser) -> list[ReflectionOut]:
    query = select(Reflection).options(selectinload(Reflection.author))
    if is_member(viewer):
        query = query.where(
            or_(Reflection.status == ReviewStatus.APPROVED, Reflection.author_id == viewer.id)
        )
    else:
        query = query.where(
            Reflection.status == ReviewStatus.APPROVED,
            Reflection.visibility == Visibility.PUBLIC,
        )
    reflections = db.scalars(query.order_by(Reflection.created_at.desc()).limit(100))
    return [reflection_out(reflection, viewer) for reflection in reflections]


@router.post("/reflections", status_code=status.HTTP_201_CREATED)
def create_reflection(data: ReflectionIn, db: Db, member: Member) -> ReflectionOut:
    reflection = Reflection(**data.model_dump(), author_id=member.id)
    approve_if_admin(reflection, member)
    db.add(reflection)
    db.commit()
    return reflection_out(reflection, member)


@router.delete("/reflections/{reflection_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_reflection(reflection_id: uuid.UUID, db: Db, member: Member) -> Response:
    return delete_own(db, db.get(Reflection, reflection_id), member)


# --- Songs ------------------------------------------------------------------


@router.get("/songs")
def list_songs(db: Db) -> list[SongOut]:
    songs = db.scalars(select(Song).order_by(Song.category, Song.title))
    return [SongOut.model_validate(song) for song in songs]


@router.post("/songs", status_code=status.HTTP_201_CREATED)
def add_song(data: SongIn, db: Db, admin: Admin) -> SongOut:
    link = parse_song_link(data.url)
    if link is None:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, "Please paste a YouTube or Spotify link."
        )
    provider, external_id = link
    song = Song(
        title=data.title,
        artist=data.artist,
        category=data.category,
        provider=provider,
        external_id=external_id,
    )
    db.add(song)
    try:
        db.commit()
    except IntegrityError as error:
        raise HTTPException(status.HTTP_409_CONFLICT, "This song was already added.") from error
    return SongOut.model_validate(song)


@router.delete("/songs/{song_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_song(song_id: uuid.UUID, db: Db, admin: Admin) -> Response:
    song = db.get(Song, song_id)
    if song is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Song not found.")
    db.delete(song)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --- Announcements ----------------------------------------------------------


@router.get("/announcements")
def list_announcements(db: Db, member: Member) -> list[AnnouncementOut]:
    announcements = db.scalars(
        select(Announcement).order_by(Announcement.created_at.desc()).limit(50)
    )
    return [AnnouncementOut.model_validate(item) for item in announcements]


@router.post("/announcements", status_code=status.HTTP_201_CREATED)
def create_announcement(
    data: AnnouncementIn, db: Db, admin: Admin, tasks: BackgroundTasks
) -> AnnouncementOut:
    announcement = Announcement(title=data.title, body=data.body, author_id=admin.id)
    db.add(announcement)
    if data.send_email:
        recipients = db.scalars(
            select(User.email).where(
                User.status == MemberStatus.APPROVED,
                User.wants_announcement_emails,
                User.email_verified_at.is_not(None),
            )
        ).all()
        announcement.emailed_at = now()
        announcement.email_recipient_count = len(recipients)
        footer = f"\n\nTo stop these emails: {get_settings().site_url}/members/profile"
        tasks.add_task(send_to_many, list(recipients), data.title, data.body + footer)
    db.commit()
    return AnnouncementOut.model_validate(announcement)


@router.delete("/announcements/{announcement_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_announcement(announcement_id: uuid.UUID, db: Db, admin: Admin) -> Response:
    announcement = db.get(Announcement, announcement_id)
    if announcement is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Announcement not found.")
    db.delete(announcement)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --- Readings ---------------------------------------------------------------


@router.get("/readings/random")
def random_reading(db: Db, exclude: uuid.UUID | None = None) -> ReadingOut:
    """A random reading, avoiding the one just shown when there is another."""
    reading = db.scalar(
        select(Reading).order_by(Reading.id == exclude, func.random()).limit(1)
        if exclude
        else select(Reading).order_by(func.random()).limit(1)
    )
    if reading is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No readings have been added yet.")
    return ReadingOut.model_validate(reading)
