from typing import Annotated

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import select

from app.core.db import Db
from app.core.security import SESSION_COOKIE, hash_token, now
from app.models import MemberStatus, Role, User, UserSession


def get_optional_user(request: Request, db: Db) -> User | None:
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        return None
    return db.scalar(
        select(User)
        .join(UserSession, UserSession.user_id == User.id)
        .where(UserSession.token_hash == hash_token(token), UserSession.expires_at > now())
    )


OptionalUser = Annotated[User | None, Depends(get_optional_user)]


def is_member(user: User | None) -> bool:
    return user is not None and user.status == MemberStatus.APPROVED


def is_admin(user: User | None) -> bool:
    return is_member(user) and user.role == Role.ADMIN


def get_current_user(user: OptionalUser) -> User:
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Please sign in.")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def get_member(user: CurrentUser) -> User:
    if not is_member(user):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Your membership has not been approved yet.")
    return user


Member = Annotated[User, Depends(get_member)]


def get_admin(user: Member) -> User:
    if not is_admin(user):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only an admin can do this.")
    return user


Admin = Annotated[User, Depends(get_admin)]
