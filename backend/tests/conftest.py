import os

# Set before the app is imported, so tests can never touch the development database.
os.environ.update(
    ENVIRONMENT="test",
    SITE_URL="http://testserver",
    DB_NAME="guruseva_test",
    STRIPE_SECRET_KEY="sk_test_not_real",
    STRIPE_WEBHOOK_SECRET="whsec_test",
    NONPROFIT_LEGAL_NAME="Test Sangat",
    NONPROFIT_EIN="00-0000000",
    GOOGLE_CLIENT_ID="",
    GOOGLE_CLIENT_SECRET="",
)

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.core import email as email_module
from app.core.db import SessionLocal, engine
from app.core.security import hash_password, now
from app.main import app
from app.models import Base, MemberStatus, Role, User

PASSWORD = "correct horse battery"
PASSWORD_HASH = hash_password(PASSWORD)


@pytest.fixture(scope="session", autouse=True)
def schema():
    with engine.begin() as connection:
        connection.execute(text("DROP SCHEMA public CASCADE; CREATE SCHEMA public"))
    command.upgrade(Config("alembic.ini"), "head")


@pytest.fixture(autouse=True)
def clean_tables():
    yield
    tables = ", ".join(Base.metadata.tables)
    with engine.begin() as connection:
        connection.execute(text(f"TRUNCATE {tables} CASCADE"))


@pytest.fixture
def db():
    with SessionLocal() as session:
        yield session


@pytest.fixture
def outbox(monkeypatch):
    """Collects emails instead of sending them."""
    sent = []

    def fake_send(to, subject, body):
        sent.append({"to": to, "subject": subject, "body": body})
        return True

    monkeypatch.setattr(email_module, "send_email", fake_send)
    for module in ("auth", "admin", "donations"):
        monkeypatch.setattr(f"app.routers.{module}.send_email", fake_send)
    return sent


@pytest.fixture
def visitor():
    return TestClient(app)


@pytest.fixture
def sign_in(db):
    """Create an account and return a client signed in as that person."""

    def create(name, role=Role.MEMBER, status=MemberStatus.APPROVED):
        email = f"{name.lower()}@example.com"
        db.add(
            User(
                email=email,
                full_name=name,
                role=role,
                status=status,
                password_hash=PASSWORD_HASH,
                email_verified_at=now(),
            )
        )
        db.commit()
        client = TestClient(app)
        response = client.post("/api/auth/login", json={"email": email, "password": PASSWORD})
        assert response.status_code == 200, response.text
        return client

    return create


@pytest.fixture
def admin(sign_in, outbox):
    return sign_in("Admin", role=Role.ADMIN)


@pytest.fixture
def member(sign_in, outbox):
    return sign_in("Asha")
