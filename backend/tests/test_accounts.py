import re

import pytest
from fastapi import BackgroundTasks
from sqlalchemy import select

from app.models import MemberStatus, Role, User
from app.routers.auth import find_or_create_google_user

NEW = {"full_name": "Ravi Kumar", "email": "Ravi@Example.com", "password": "a long password"}
LOGIN = {"email": "ravi@example.com", "password": "a long password"}


def token_from(message):
    return re.search(r"token=([\w-]+)", message["body"])[1]


def test_join_flow_from_registration_to_approval(visitor, admin, outbox):
    assert visitor.post("/api/auth/register", json=NEW).status_code == 202
    assert visitor.post("/api/auth/login", json=LOGIN).status_code == 403

    token = token_from(outbox[-1])
    assert visitor.post("/api/auth/verify-email", json={"token": token}).status_code == 200
    assert outbox[-1]["to"] == "admin@example.com"
    # A link works once only.
    assert visitor.post("/api/auth/verify-email", json={"token": token}).status_code == 400

    user = visitor.post("/api/auth/login", json=LOGIN).json()
    assert user["status"] == "pending"
    assert visitor.get("/api/prayers").status_code == 403

    approved = admin.patch(f"/api/admin/members/{user['id']}", json={"status": "approved"})
    assert approved.status_code == 200
    assert outbox[-1]["subject"] == "Welcome to the Sangat"
    assert visitor.get("/api/prayers").status_code == 200


def test_registering_a_known_email_looks_the_same(visitor, member):
    known = visitor.post("/api/auth/register", json={**NEW, "email": "asha@example.com"})
    unknown = visitor.post("/api/auth/register", json=NEW)
    assert (known.status_code, known.json()) == (unknown.status_code, unknown.json())


def test_repeated_wrong_passwords_are_slowed_down(visitor, member):
    wrong = {"email": "asha@example.com", "password": "guess"}
    codes = [visitor.post("/api/auth/login", json=wrong).status_code for _ in range(11)]
    assert codes == [401] * 10 + [429]


def test_password_reset_signs_out_other_devices(visitor, member, outbox):
    visitor.post("/api/auth/forgot-password", json={"email": "asha@example.com"})
    reset = {"token": token_from(outbox[-1]), "password": "a brand new password"}
    assert visitor.post("/api/auth/reset-password", json=reset).status_code == 200
    assert member.get("/api/auth/me").json() is None
    login = {"email": "asha@example.com", "password": "a brand new password"}
    assert visitor.post("/api/auth/login", json=login).status_code == 200


def test_logout_ends_the_session_on_the_server(member):
    cookies = dict(member.cookies)
    member.post("/api/auth/logout")
    member.cookies.update(cookies)
    assert member.get("/api/auth/me").json() is None


def test_suspending_a_member_removes_access(admin, member):
    user_id = member.get("/api/auth/me").json()["id"]
    admin.patch(f"/api/admin/members/{user_id}", json={"status": "suspended"})
    assert member.get("/api/prayers").status_code == 401


def test_admins_cannot_lock_themselves_out(admin):
    me = admin.get("/api/auth/me").json()["id"]
    assert admin.patch(f"/api/admin/members/{me}", json={"role": "member"}).status_code == 409


@pytest.mark.parametrize("path", ["members", "review"])
def test_admin_pages_are_closed_to_members(visitor, member, path):
    assert visitor.get(f"/api/admin/{path}").status_code == 401
    assert member.get(f"/api/admin/{path}").status_code == 403


def test_writes_from_other_websites_are_refused(member):
    evil = {"Origin": "https://evil.example"}
    assert member.post("/api/auth/logout", headers=evil).status_code == 403
    assert member.get("/api/auth/me").json() is not None


def test_google_sign_in_waits_for_approval(db):
    user = find_or_create_google_user(db, BackgroundTasks(), "g-1", "New@Example.com", "New")
    db.commit()
    assert (user.email, user.status, user.role) == (
        "new@example.com",
        MemberStatus.PENDING,
        Role.MEMBER,
    )
    again = find_or_create_google_user(db, BackgroundTasks(), "g-1", "new@example.com", "New")
    assert again.id == user.id


def test_google_discards_a_password_set_by_someone_unverified(db, visitor, outbox):
    visitor.post("/api/auth/register", json=NEW)
    find_or_create_google_user(db, BackgroundTasks(), "g-2", "ravi@example.com", "Ravi")
    db.commit()
    assert db.scalar(select(User.password_hash).where(User.google_sub == "g-2")) is None
    assert visitor.post("/api/auth/login", json=LOGIN).status_code == 401
