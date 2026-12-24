from alembic import context
from sqlalchemy import text

from app.core.db import engine
from app.models import Base


def run_migrations() -> None:
    with engine.connect() as connection:
        context.configure(connection=connection, target_metadata=Base.metadata)
        with context.begin_transaction():
            # Released when the transaction ends. Makes a second container wait its turn.
            connection.execute(text("SELECT pg_advisory_xact_lock(720720)"))
            context.run_migrations()


if context.is_offline_mode():
    raise SystemExit("Offline migrations are not supported; run against a database.")
run_migrations()
