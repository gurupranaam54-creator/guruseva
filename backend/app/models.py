import uuid
from datetime import datetime
from enum import StrEnum

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    MetaData,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    metadata = MetaData(
        naming_convention={
            "ix": "ix_%(column_0_label)s",
            "uq": "uq_%(table_name)s_%(column_0_N_name)s",
            "ck": "ck_%(table_name)s_%(constraint_name)s",
            "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
            "pk": "pk_%(table_name)s",
        }
    )
    type_annotation_map = {datetime: DateTime(timezone=True)}


def text_enum(enum: type[StrEnum]) -> Enum:
    """Store enums as text with a CHECK, so adding a value is a simple migration."""
    return Enum(
        enum,
        native_enum=False,
        create_constraint=True,
        length=32,
        name=enum.__name__.lower(),
        values_callable=lambda members: [m.value for m in members],
    )


class Role(StrEnum):
    MEMBER = "member"
    ADMIN = "admin"


class MemberStatus(StrEnum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    SUSPENDED = "suspended"


class ReviewStatus(StrEnum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class TokenPurpose(StrEnum):
    VERIFY_EMAIL = "verify_email"
    RESET_PASSWORD = "reset_password"


class EventKind(StrEnum):
    SATSANG = "satsang"
    GROUP_PRAYER = "group_prayer"
    MEETING = "meeting"


class EventFormat(StrEnum):
    ONLINE = "online"
    IN_PERSON = "in_person"
    HYBRID = "hybrid"


class SongProvider(StrEnum):
    YOUTUBE = "youtube"
    SPOTIFY = "spotify"


class Visibility(StrEnum):
    MEMBERS = "members"
    PUBLIC = "public"


class DonationStatus(StrEnum):
    PENDING = "pending"
    PAID = "paid"
    EXPIRED = "expired"
    REFUNDED = "refunded"


class IdMixin:
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())


class User(IdMixin, Base):
    __tablename__ = "users"

    # Always stored lower-case; see app.core.security.normalize_email.
    email: Mapped[str] = mapped_column(String(320), unique=True)
    full_name: Mapped[str] = mapped_column(String(120))
    phone: Mapped[str | None] = mapped_column(String(40))
    # Shown to admins only, to help them recognise who is asking to join.
    introduction: Mapped[str | None] = mapped_column(Text)
    password_hash: Mapped[str | None] = mapped_column(String(255))
    google_sub: Mapped[str | None] = mapped_column(String(255), unique=True)
    role: Mapped[Role] = mapped_column(text_enum(Role), default=Role.MEMBER)
    status: Mapped[MemberStatus] = mapped_column(
        text_enum(MemberStatus), default=MemberStatus.PENDING, index=True
    )
    email_verified_at: Mapped[datetime | None]
    wants_announcement_emails: Mapped[bool] = mapped_column(default=True)


class UserSession(IdMixin, Base):
    __tablename__ = "user_sessions"

    # Only a hash is stored, so a database leak does not expose live sessions.
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    expires_at: Mapped[datetime]

    user: Mapped[User] = relationship()


class EmailToken(IdMixin, Base):
    __tablename__ = "email_tokens"

    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    purpose: Mapped[TokenPurpose] = mapped_column(text_enum(TokenPurpose))
    expires_at: Mapped[datetime]
    used_at: Mapped[datetime | None]

    user: Mapped[User] = relationship()


class AuthAttempt(IdMixin, Base):
    """Recent sign-in and reset attempts, used to slow down password guessing."""

    __tablename__ = "auth_attempts"
    __table_args__ = (Index("ix_auth_attempts_key_created", "key", "created_at"),)

    key: Mapped[str] = mapped_column(String(400))


class ReviewMixin:
    """Content written by members stays hidden until an admin approves it."""

    status: Mapped[ReviewStatus] = mapped_column(
        text_enum(ReviewStatus), default=ReviewStatus.PENDING, index=True
    )
    reviewed_at: Mapped[datetime | None]
    reviewed_by_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL")
    )


class Event(IdMixin, ReviewMixin, Base):
    __tablename__ = "events"
    __table_args__ = (
        CheckConstraint("ends_at > starts_at", name="ends_after_start"),
        CheckConstraint("capacity IS NULL OR capacity > 0", name="capacity_positive"),
    )

    kind: Mapped[EventKind] = mapped_column(text_enum(EventKind))
    format: Mapped[EventFormat] = mapped_column(text_enum(EventFormat))
    title: Mapped[str] = mapped_column(String(160))
    description: Mapped[str] = mapped_column(Text, default="")
    starts_at: Mapped[datetime] = mapped_column(index=True)
    ends_at: Mapped[datetime]
    # Venue, parking and meeting link are returned to approved members only.
    venue: Mapped[str | None] = mapped_column(String(160))
    address: Mapped[str | None] = mapped_column(String(300))
    parking_notes: Mapped[str | None] = mapped_column(Text)
    meeting_url: Mapped[str | None] = mapped_column(String(500))
    capacity: Mapped[int | None]
    cancelled_at: Mapped[datetime | None]
    host_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), index=True
    )

    host: Mapped[User | None] = relationship(foreign_keys=[host_id])
    rsvps: Mapped[list["Rsvp"]] = relationship(back_populates="event", cascade="all, delete-orphan")
    seva_needs: Mapped[list["SevaNeed"]] = relationship(
        back_populates="event", cascade="all, delete-orphan", order_by="SevaNeed.created_at"
    )


class Rsvp(IdMixin, Base):
    __tablename__ = "rsvps"
    __table_args__ = (
        UniqueConstraint("event_id", "user_id"),
        CheckConstraint("party_size BETWEEN 1 AND 20", name="party_size_range"),
    )

    event_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"))
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    party_size: Mapped[int] = mapped_column(default=1)

    event: Mapped[Event] = relationship(back_populates="rsvps")
    user: Mapped[User] = relationship()


class SevaNeed(IdMixin, Base):
    __tablename__ = "seva_needs"
    __table_args__ = (CheckConstraint("people_needed > 0", name="people_needed_positive"),)

    event_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("events.id", ondelete="CASCADE"), index=True
    )
    title: Mapped[str] = mapped_column(String(120))
    details: Mapped[str] = mapped_column(Text, default="")
    people_needed: Mapped[int] = mapped_column(default=1)

    event: Mapped[Event] = relationship(back_populates="seva_needs")
    signups: Mapped[list["SevaSignup"]] = relationship(
        back_populates="need", cascade="all, delete-orphan"
    )


class SevaSignup(IdMixin, Base):
    __tablename__ = "seva_signups"
    __table_args__ = (UniqueConstraint("need_id", "user_id"),)

    need_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("seva_needs.id", ondelete="CASCADE"))
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    note: Mapped[str] = mapped_column(String(300), default="")

    need: Mapped[SevaNeed] = relationship(back_populates="signups")
    user: Mapped[User] = relationship()


class PrayerRequest(IdMixin, ReviewMixin, Base):
    __tablename__ = "prayer_requests"

    author_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    title: Mapped[str] = mapped_column(String(160))
    body: Mapped[str] = mapped_column(Text)
    # Hides the name from members. Admins still see it while reviewing.
    is_anonymous: Mapped[bool] = mapped_column(default=False)

    author: Mapped[User] = relationship(foreign_keys=[author_id])
    offerings: Mapped[list["PrayerOffering"]] = relationship(
        back_populates="prayer", cascade="all, delete-orphan"
    )


class PrayerOffering(IdMixin, Base):
    """One member saying "I prayed for this"."""

    __tablename__ = "prayer_offerings"
    __table_args__ = (UniqueConstraint("prayer_id", "user_id"),)

    prayer_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("prayer_requests.id", ondelete="CASCADE")
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )

    prayer: Mapped[PrayerRequest] = relationship(back_populates="offerings")


class Reflection(IdMixin, ReviewMixin, Base):
    __tablename__ = "reflections"

    author_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    title: Mapped[str] = mapped_column(String(160))
    body: Mapped[str] = mapped_column(Text)
    visibility: Mapped[Visibility] = mapped_column(
        text_enum(Visibility), default=Visibility.MEMBERS
    )

    author: Mapped[User] = relationship(foreign_keys=[author_id])


class Song(IdMixin, Base):
    __tablename__ = "songs"
    __table_args__ = (UniqueConstraint("provider", "external_id"),)

    title: Mapped[str] = mapped_column(String(200))
    artist: Mapped[str] = mapped_column(String(200), default="")
    category: Mapped[str] = mapped_column(String(60), default="Shabad")
    provider: Mapped[SongProvider] = mapped_column(text_enum(SongProvider))
    # e.g. a YouTube video id, or "track/<id>" for Spotify. Never a raw URL.
    external_id: Mapped[str] = mapped_column(String(120))


class Announcement(IdMixin, Base):
    __tablename__ = "announcements"

    title: Mapped[str] = mapped_column(String(160))
    body: Mapped[str] = mapped_column(Text)
    author_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    emailed_at: Mapped[datetime | None]
    email_recipient_count: Mapped[int] = mapped_column(default=0)


class Reading(IdMixin, Base):
    __tablename__ = "readings"

    title: Mapped[str] = mapped_column(String(160), unique=True)
    body: Mapped[str] = mapped_column(Text)
    source: Mapped[str] = mapped_column(String(200))
    source_url: Mapped[str | None] = mapped_column(String(500))


class Donation(IdMixin, Base):
    __tablename__ = "donations"
    __table_args__ = (
        CheckConstraint("amount_cents > 0", name="amount_positive"),
        Index("ix_donations_status_created", "status", "created_at"),
    )

    # Donors do not need an account.
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), index=True
    )
    donor_name: Mapped[str] = mapped_column(String(120))
    donor_email: Mapped[str] = mapped_column(String(320))
    amount_cents: Mapped[int]
    currency: Mapped[str] = mapped_column(String(3), default="usd")
    status: Mapped[DonationStatus] = mapped_column(
        text_enum(DonationStatus), default=DonationStatus.PENDING
    )
    stripe_session_id: Mapped[str | None] = mapped_column(String(255), unique=True)
    stripe_payment_intent_id: Mapped[str | None] = mapped_column(String(255), unique=True)
    paid_at: Mapped[datetime | None]
