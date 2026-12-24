import uuid
from datetime import datetime
from typing import Annotated, Literal

from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    HttpUrl,
    StringConstraints,
    model_validator,
)

from app.models import (
    DonationStatus,
    EventFormat,
    EventKind,
    MemberStatus,
    ReviewStatus,
    Role,
    SongProvider,
    Visibility,
)


def text(max_length: int, min_length: int = 1):
    return Annotated[
        str,
        StringConstraints(strip_whitespace=True, min_length=min_length, max_length=max_length),
    ]


Name = text(120, 2)
Title = text(160, 2)
Body = text(10_000)
Password = Annotated[str, StringConstraints(min_length=10, max_length=128)]


class Out(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class Message(BaseModel):
    message: str


# --- Accounts ---------------------------------------------------------------


class RegisterIn(BaseModel):
    full_name: Name
    email: EmailStr
    password: Password
    phone: text(40, 0) | None = None
    introduction: text(1000, 0) | None = None


class LoginIn(BaseModel):
    email: EmailStr
    password: Annotated[str, StringConstraints(max_length=128)]


class EmailIn(BaseModel):
    email: EmailStr


class TokenIn(BaseModel):
    token: text(200)


class ResetPasswordIn(TokenIn):
    password: Password


class ProfileIn(BaseModel):
    full_name: Name
    phone: text(40, 0) | None = None
    introduction: text(1000, 0) | None = None
    wants_announcement_emails: bool


class UserOut(Out):
    id: uuid.UUID
    email: str
    full_name: str
    phone: str | None
    introduction: str | None
    role: Role
    status: MemberStatus
    wants_announcement_emails: bool
    created_at: datetime


class MemberUpdateIn(BaseModel):
    status: MemberStatus | None = None
    role: Role | None = None


class SiteConfigOut(BaseModel):
    google_enabled: bool
    donations_enabled: bool
    nonprofit_legal_name: str
    nonprofit_ein: str


# --- Events and seva --------------------------------------------------------


class SevaNeedIn(BaseModel):
    title: text(120, 2)
    details: text(1000, 0) = ""
    people_needed: Annotated[int, Field(ge=1, le=100)] = 1


class EventIn(BaseModel):
    kind: EventKind
    format: EventFormat
    title: Title
    description: text(5000, 0) = ""
    starts_at: AwareDatetime
    ends_at: AwareDatetime
    venue: text(160, 0) | None = None
    address: text(300, 0) | None = None
    parking_notes: text(1000, 0) | None = None
    meeting_url: HttpUrl | None = None
    capacity: Annotated[int, Field(ge=1, le=5000)] | None = None
    seva_needs: Annotated[list[SevaNeedIn], Field(max_length=20)] = []

    @model_validator(mode="after")
    def check_times(self) -> "EventIn":
        if self.ends_at <= self.starts_at:
            raise ValueError("The end time must be after the start time.")
        return self


class EventCreateIn(EventIn):
    # 1 = a single event. Admins can create a weekly series in one step.
    repeat_weeks: Annotated[int, Field(ge=1, le=26)] = 1


class SevaNeedOut(BaseModel):
    id: uuid.UUID
    title: str
    details: str
    people_needed: int
    people_signed_up: int
    signed_up: bool
    # Names are for approved members only.
    volunteers: list[str]


class EventOut(BaseModel):
    id: uuid.UUID
    kind: EventKind
    format: EventFormat
    title: str
    description: str
    starts_at: datetime
    ends_at: datetime
    capacity: int | None
    cancelled: bool
    status: ReviewStatus
    host_name: str | None
    attending_count: int
    my_party_size: int | None
    can_manage: bool
    # False for visitors: the location and meeting link are withheld.
    details_visible: bool
    venue: str | None = None
    address: str | None = None
    parking_notes: str | None = None
    meeting_url: str | None = None
    seva_needs: list[SevaNeedOut]


class RsvpIn(BaseModel):
    party_size: Annotated[int, Field(ge=1, le=20)] = 1


class SevaSignupIn(BaseModel):
    note: text(300, 0) = ""


# --- Prayers, reflections, songs, announcements, readings -------------------


class PrayerIn(BaseModel):
    title: Title
    body: Body
    is_anonymous: bool = False


class PrayerOut(BaseModel):
    id: uuid.UUID
    title: str
    body: str
    author_name: str | None
    is_anonymous: bool
    is_mine: bool
    status: ReviewStatus
    prayed_count: int
    i_prayed: bool
    created_at: datetime


class ReflectionIn(BaseModel):
    title: Title
    body: Body
    visibility: Visibility = Visibility.MEMBERS


class ReflectionOut(BaseModel):
    id: uuid.UUID
    title: str
    body: str
    author_name: str
    visibility: Visibility
    is_mine: bool
    status: ReviewStatus
    created_at: datetime


class SongIn(BaseModel):
    title: text(200)
    artist: text(200, 0) = ""
    category: text(60) = "Shabad"
    url: text(500)


class SongOut(Out):
    id: uuid.UUID
    title: str
    artist: str
    category: str
    provider: SongProvider
    external_id: str


class AnnouncementIn(BaseModel):
    title: Title
    body: Body
    send_email: bool = False


class AnnouncementOut(Out):
    id: uuid.UUID
    title: str
    body: str
    created_at: datetime
    emailed_at: datetime | None
    email_recipient_count: int


class ReadingOut(Out):
    id: uuid.UUID
    title: str
    body: str
    source: str
    source_url: str | None


# --- Review queue -----------------------------------------------------------


class ReviewItem(BaseModel):
    type: Literal["event", "prayer", "reflection"]
    id: uuid.UUID
    title: str
    body: str
    author_name: str | None
    detail: str
    created_at: datetime


class ReviewDecisionIn(BaseModel):
    decision: Literal["approved", "rejected"]


# --- Donations --------------------------------------------------------------


class DonationIn(BaseModel):
    donor_name: Name
    donor_email: EmailStr
    # $1 to $25,000
    amount_cents: Annotated[int, Field(ge=100, le=2_500_000)]


class CheckoutOut(BaseModel):
    checkout_url: str


class DonationOut(Out):
    id: uuid.UUID
    donor_name: str
    donor_email: str
    amount_cents: int
    currency: str
    status: DonationStatus
    created_at: datetime
    paid_at: datetime | None


class DonationSummary(BaseModel):
    total_paid_cents: int
    paid_count: int
    donations: list[DonationOut]
