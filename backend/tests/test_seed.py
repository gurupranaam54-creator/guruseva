from sqlalchemy import delete, func, select

from app.cli import seed
from app.core.db import SessionLocal
from app.models import Event, Reading, Song
from app.seed_data import READINGS, SONGS


def counts(db):
    return [db.scalar(select(func.count()).select_from(model)) for model in (Reading, Song, Event)]


def test_seeding_again_adds_nothing_and_keeps_removed_songs_away():
    with SessionLocal() as db:
        seed(db, 2, None)
        assert counts(db) == [len(READINGS), len(SONGS), 2]

        db.execute(delete(Song).where(Song.external_id == SONGS[0][0]))
        db.commit()
        seed(db, 2, None)
        assert counts(db) == [len(READINGS), len(SONGS) - 1, 2]
