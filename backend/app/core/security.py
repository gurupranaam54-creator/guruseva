import hashlib
import secrets
from datetime import UTC, datetime, timedelta

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import HTTPException, Response, status
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import AuthAttempt, EmailToken, TokenPurpose, User, UserSession

SESSION_COOKIE = "guruseva_session"

_hasher = PasswordHasher()
# Verified against when an account does not exist, so timing does not reveal that.
_DUMMY_HASH = _hasher.hash(secrets.token_urlsafe(16))


def now() -> datetime:
    return datetime.now(UTC)


def normalize_email(email: str) -> str:
    return email.strip().lower()


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password: str, password_hash: str | None) -> bool:
    try:
        _hasher.verify(password_hash or _DUMMY_HASH, password)
    except (VerificationError, InvalidHashError):
        return False
    return password_hash is not None


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def start_session(db: Session, response: Response, user: User) -> None:
    settings = get_settings()
    token = secrets.token_urlsafe(32)
    lifetime = timedelta(days=settings.session_days)
    db.execute(delete(UserSession).where(UserSession.expires_at < now()))
    db.add(UserSession(token_hash=hash_token(token), user_id=user.id, expires_at=now() + lifetime))
    db.commit()
    response.set_cookie(
        SESSION_COOKIE,
        token,
        max_age=int(lifetime.total_seconds()),
        httponly=True,
        secure=settings.secure_cookies,
        samesite="lax",
        path="/",
    )


def end_all_sessions(db: Session, user: User) -> None:
    db.execute(delete(UserSession).where(UserSession.user_id == user.id))


def issue_email_token(db: Session, user: User, purpose: TokenPurpose, lifetime: timedelta) -> str:
    token = secrets.token_urlsafe(32)
    db.add(
        EmailToken(
            token_hash=hash_token(token),
            user_id=user.id,
            purpose=purpose,
            expires_at=now() + lifetime,
        )
    )
    return token


def redeem_email_token(db: Session, token: str, purpose: TokenPurpose) -> User:
    record = db.scalar(
        select(EmailToken)
        .where(
            EmailToken.token_hash == hash_token(token),
            EmailToken.purpose == purpose,
            EmailToken.used_at.is_(None),
            EmailToken.expires_at > now(),
        )
        .with_for_update()
    )
    if record is None:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "This link has expired or was already used."
        )
    record.used_at = now()
    return record.user


def throttle(db: Session, key: str, limit: int, window: timedelta) -> None:
    """Record an attempt, refusing once `limit` is reached within `window`."""
    db.execute(delete(AuthAttempt).where(AuthAttempt.created_at < now() - timedelta(days=1)))
    recent = db.scalar(
        select(func.count())
        .select_from(AuthAttempt)
        .where(AuthAttempt.key == key, AuthAttempt.created_at > now() - window)
    )
    if recent >= limit:
        db.commit()
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            "Too many attempts. Please wait a few minutes and try again.",
        )
    db.add(AuthAttempt(key=key))
    db.commit()


def clear_throttle(db: Session, key: str) -> None:
    db.execute(delete(AuthAttempt).where(AuthAttempt.key == key))
