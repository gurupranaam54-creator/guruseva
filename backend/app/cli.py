"""Maintenance commands. Run with: uv run python -m app.cli <command>"""

import argparse
import getpass
import sys
from datetime import datetime, time, timedelta

from pydantic import TypeAdapter, ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.db import SessionLocal
from app.core.security import hash_password, normalize_email, now
from app.models import (
    Event,
    EventFormat,
    EventKind,
    MemberStatus,
    Reading,
    ReviewStatus,
    Role,
    Song,
    SongProvider,
    User,
)
from app.routers.events import PACIFIC, weeks_later
from app.schemas import Password
from app.seed_data import READINGS, SATSANG_DESCRIPTION, SONGS


def make_admin(db: Session, email: str, name: str) -> None:
    """Create the first admin, or promote an existing member."""
    email = normalize_email(email)
    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        password = getpass.getpass("Choose a password (10+ characters): ")
        try:
            TypeAdapter(Password).validate_python(password)
        except ValidationError:
            sys.exit("The password must be 10 to 128 characters.")
        if getpass.getpass("Repeat the password: ") != password:
            sys.exit("The passwords do not match.")
        user = User(email=email, full_name=name, password_hash=hash_password(password))
        db.add(user)
    user.role = Role.ADMIN
    user.status = MemberStatus.APPROVED
    user.email_verified_at = user.email_verified_at or now()
    db.commit()
    print(f"{email} is now an admin.")


def seed(db: Session, weeks: int, meeting_url: str | None) -> None:
    """Add the readings, sample songs and upcoming Monday satsangs. Safe to run again."""
    known = set(db.scalars(select(Reading.title)))
    readings = [Reading(**item) for item in READINGS if item["title"] not in known]
    db.add_all(readings)

    # Only for an empty library, so songs an admin has removed do not come back.
    songs = []
    if db.scalar(select(Song.id).limit(1)) is None:
        songs = [
            Song(
                title=title,
                artist=artist,
                category=category,
                provider=SongProvider.YOUTUBE,
                external_id=video_id,
            )
            for video_id, title, artist, category in SONGS
        ]
        db.add_all(songs)

    today = datetime.now(PACIFIC).date()
    monday = today + timedelta(days=(7 - today.weekday()) % 7 or 7)
    start = datetime.combine(monday, time(17, 40), PACIFIC)
    added = 0
    for week in range(weeks):
        starts_at = weeks_later(start, week)
        exists = db.scalar(
            select(Event.id).where(Event.kind == EventKind.SATSANG, Event.starts_at == starts_at)
        )
        if exists:
            continue
        db.add(
            Event(
                kind=EventKind.SATSANG,
                format=EventFormat.ONLINE,
                title="Weekly Satsang",
                description=SATSANG_DESCRIPTION,
                starts_at=starts_at,
                ends_at=starts_at + timedelta(minutes=85),
                meeting_url=meeting_url,
                status=ReviewStatus.APPROVED,
            )
        )
        added += 1
    db.commit()
    print(f"Added {len(readings)} readings, {len(songs)} songs and {added} satsangs.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    admin = commands.add_parser("make-admin", help=make_admin.__doc__)
    admin.add_argument("email")
    admin.add_argument("--name", default="Sangat Admin")
    seeding = commands.add_parser("seed", help=seed.__doc__)
    seeding.add_argument("--weeks", type=int, default=8)
    seeding.add_argument("--meeting-url", help="Zoom link, shown to approved members only")
    args = parser.parse_args()

    with SessionLocal() as db:
        if args.command == "make-admin":
            make_admin(db, args.email, args.name)
        else:
            seed(db, args.weeks, args.meeting_url)


if __name__ == "__main__":
    main()
