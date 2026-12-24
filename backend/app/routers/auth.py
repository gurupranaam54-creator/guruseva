import logging
from datetime import timedelta

from authlib.integrations.starlette_client import OAuth, OAuthError
from fastapi import APIRouter, BackgroundTasks, HTTPException, Request, Response, status
from fastapi.responses import RedirectResponse
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.db import Db
from app.core.email import send_email
from app.core.security import (
    SESSION_COOKIE,
    clear_throttle,
    end_all_sessions,
    hash_password,
    hash_token,
    issue_email_token,
    normalize_email,
    now,
    redeem_email_token,
    start_session,
    throttle,
    verify_password,
)
from app.deps import CurrentUser, OptionalUser
from app.models import MemberStatus, Role, TokenPurpose, User, UserSession
from app.schemas import (
    EmailIn,
    LoginIn,
    Message,
    ProfileIn,
    RegisterIn,
    ResetPasswordIn,
    TokenIn,
    UserOut,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/auth", tags=["accounts"])
settings = get_settings()

oauth = OAuth()
if settings.google_enabled:
    oauth.register(
        "google",
        client_id=settings.google_client_id,
        client_secret=settings.google_client_secret.get_secret_value(),
        server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
        client_kwargs={"scope": "openid email profile", "code_challenge_method": "S256"},
    )

# The same reply whether or not the address is known, so nobody can probe for members.
CHECK_EMAIL = Message(message="Please check your email for a link to continue.")


def send_verification(db: Session, tasks: BackgroundTasks, user: User) -> None:
    token = issue_email_token(db, user, TokenPurpose.VERIFY_EMAIL, timedelta(days=2))
    link = f"{settings.site_url}/verify-email?token={token}"
    tasks.add_task(
        send_email,
        user.email,
        "Please confirm your email",
        f"Jai Guruji {user.full_name},\n\nPlease confirm your email address:\n{link}\n\n"
        "After that, an admin will review your request to join. This link works for 2 days.",
    )


def notify_admins(db: Session, tasks: BackgroundTasks, user: User) -> None:
    admins = db.scalars(
        select(User.email).where(User.role == Role.ADMIN, User.status == MemberStatus.APPROVED)
    ).all()
    for email in admins:
        tasks.add_task(
            send_email,
            email,
            "New request to join the Sangat",
            f"{user.full_name} has asked to join.\n\nReview it here:\n{settings.site_url}/admin",
        )


@router.post("/register", status_code=status.HTTP_202_ACCEPTED)
def register(data: RegisterIn, db: Db, tasks: BackgroundTasks) -> Message:
    email = normalize_email(data.email)
    throttle(db, f"register:{email}", limit=5, window=timedelta(hours=1))
    password_hash = hash_password(data.password)
    existing = db.scalar(select(User).where(User.email == email))
    if existing is not None:
        if existing.email_verified_at is None:
            send_verification(db, tasks, existing)
            db.commit()
        else:
            tasks.add_task(
                send_email,
                email,
                "You already have an account",
                "Someone tried to register with this email, but you already have an account.\n\n"
                f"Sign in: {settings.site_url}/login\n"
                f"Forgot your password? {settings.site_url}/forgot-password",
            )
        return CHECK_EMAIL

    user = User(
        email=email,
        full_name=data.full_name,
        phone=data.phone or None,
        introduction=data.introduction or None,
        password_hash=password_hash,
    )
    db.add(user)
    db.flush()
    send_verification(db, tasks, user)
    db.commit()
    return CHECK_EMAIL


@router.post("/verify-email")
def verify_email(data: TokenIn, db: Db, tasks: BackgroundTasks) -> Message:
    user = redeem_email_token(db, data.token, TokenPurpose.VERIFY_EMAIL)
    if user.email_verified_at is None:
        user.email_verified_at = now()
        if user.status == MemberStatus.PENDING:
            notify_admins(db, tasks, user)
    db.commit()
    return Message(message="Your email is confirmed. You can now sign in.")


@router.post("/login")
def login(data: LoginIn, db: Db, response: Response) -> UserOut:
    email = normalize_email(data.email)
    key = f"login:{email}"
    throttle(db, key, limit=10, window=timedelta(minutes=15))
    user = db.scalar(select(User).where(User.email == email))
    if not verify_password(data.password, user.password_hash if user else None):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "The email or password is incorrect.")
    if user.email_verified_at is None:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Please confirm your email first. Register again to receive a new link.",
        )
    clear_throttle(db, key)
    start_session(db, response, user)
    return UserOut.model_validate(user)


@router.post("/logout")
def logout(request: Request, response: Response, db: Db) -> Message:
    if token := request.cookies.get(SESSION_COOKIE):
        db.execute(delete(UserSession).where(UserSession.token_hash == hash_token(token)))
        db.commit()
    response.delete_cookie(SESSION_COOKIE, path="/")
    return Message(message="You are signed out.")


@router.post("/forgot-password", status_code=status.HTTP_202_ACCEPTED)
def forgot_password(data: EmailIn, db: Db, tasks: BackgroundTasks) -> Message:
    email = normalize_email(data.email)
    throttle(db, f"reset:{email}", limit=5, window=timedelta(hours=1))
    user = db.scalar(select(User).where(User.email == email))
    if user is not None:
        token = issue_email_token(db, user, TokenPurpose.RESET_PASSWORD, timedelta(hours=1))
        db.commit()
        tasks.add_task(
            send_email,
            email,
            "Reset your password",
            "Use this link to choose a new password. It works for 1 hour:\n"
            f"{settings.site_url}/reset-password?token={token}\n\n"
            "If you did not ask for this, you can ignore this email.",
        )
    return CHECK_EMAIL


@router.post("/reset-password")
def reset_password(data: ResetPasswordIn, db: Db, tasks: BackgroundTasks) -> Message:
    user = redeem_email_token(db, data.token, TokenPurpose.RESET_PASSWORD)
    user.password_hash = hash_password(data.password)
    # Receiving the link proves they own the address.
    if user.email_verified_at is None:
        user.email_verified_at = now()
        if user.status == MemberStatus.PENDING:
            notify_admins(db, tasks, user)
    end_all_sessions(db, user)
    clear_throttle(db, f"login:{user.email}")
    db.commit()
    return Message(message="Your password has been changed. Please sign in.")


@router.get("/me")
def me(user: OptionalUser) -> UserOut | None:
    return UserOut.model_validate(user) if user else None


@router.put("/me")
def update_me(data: ProfileIn, user: CurrentUser, db: Db) -> UserOut:
    user.full_name = data.full_name
    user.phone = data.phone or None
    user.introduction = data.introduction or None
    user.wants_announcement_emails = data.wants_announcement_emails
    db.commit()
    return UserOut.model_validate(user)


@router.get("/google/start")
async def google_start(request: Request):
    if not settings.google_enabled:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Google sign-in is not set up.")
    return await oauth.google.authorize_redirect(
        request, f"{settings.site_url}/api/auth/google/callback"
    )


@router.get("/google/callback")
async def google_callback(request: Request, db: Db, tasks: BackgroundTasks):
    failed = RedirectResponse(f"{settings.site_url}/login?error=google", status_code=303)
    if not settings.google_enabled:
        return failed
    try:
        claims = (await oauth.google.authorize_access_token(request))["userinfo"]
    except OAuthError:
        logger.warning("Google sign-in was refused or expired", exc_info=True)
        return failed
    if not claims.get("email_verified"):
        return failed

    user = find_or_create_google_user(
        db, tasks, claims["sub"], claims["email"], claims.get("name") or ""
    )
    db.commit()
    response = RedirectResponse(f"{settings.site_url}/members", status_code=303)
    start_session(db, response, user)
    return response


def find_or_create_google_user(
    db: Session, tasks: BackgroundTasks, sub: str, raw_email: str, name: str
) -> User:
    user = db.scalar(select(User).where(User.google_sub == sub))
    if user is not None:
        return user

    email = normalize_email(raw_email)
    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        user = User(
            email=email,
            full_name=(name.strip() or email.split("@")[0])[:120],
            google_sub=sub,
            email_verified_at=now(),
        )
        db.add(user)
        db.flush()
        notify_admins(db, tasks, user)
        return user

    user.google_sub = sub
    if user.email_verified_at is None:
        # Whoever set this password never proved they own the address, so discard it.
        user.password_hash = None
        user.email_verified_at = now()
        if user.status == MemberStatus.PENDING:
            notify_admins(db, tasks, user)
    return user
