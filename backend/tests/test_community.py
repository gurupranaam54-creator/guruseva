import pytest

from app.models import Reading, SongProvider
from app.song_links import parse_song_link

PRAYER = {"title": "For my mother", "body": "Please pray for her health."}
VIDEO = "abcdefghijk"
TRACK = "A" * 22


def approve(admin, kind, item):
    path = f"/api/admin/review/{kind}/{item['id']}"
    assert admin.post(path, json={"decision": "approved"}).status_code == 204


def test_prayers_are_reviewed_before_others_see_them(admin, member, visitor, sign_in):
    other = sign_in("Other")
    prayer = member.post("/api/prayers", json=PRAYER).json()
    assert prayer["status"] == "pending"
    assert other.get("/api/prayers").json() == []
    assert len(member.get("/api/prayers").json()) == 1

    approve(admin, "prayer", prayer)
    assert other.get("/api/prayers").json()[0]["author_name"] == "Asha"
    assert visitor.get("/api/prayers").status_code == 401


def test_anonymous_prayers_hide_the_name_from_members_only(admin, member, sign_in):
    other = sign_in("Other")
    prayer = member.post("/api/prayers", json={**PRAYER, "is_anonymous": True}).json()
    assert admin.get("/api/admin/review").json()[0]["author_name"] == "Asha"
    approve(admin, "prayer", prayer)
    assert "Asha" not in other.get("/api/prayers").text


def test_praying_twice_counts_once(admin, member):
    prayer = admin.post("/api/prayers", json=PRAYER).json()
    path = f"/api/prayers/{prayer['id']}/offering"
    assert member.put(path).json()["prayed_count"] == 1
    assert member.put(path).json()["prayed_count"] == 1


def test_only_the_author_or_an_admin_can_delete(admin, member, sign_in):
    other = sign_in("Other")
    first, second = (member.post("/api/prayers", json=PRAYER).json()["id"] for _ in range(2))
    assert other.delete(f"/api/prayers/{first}").status_code == 404
    assert member.delete(f"/api/prayers/{first}").status_code == 204
    assert admin.delete(f"/api/prayers/{second}").status_code == 204


def test_public_reflections_need_both_consent_and_approval(admin, member, visitor):
    shared = {"title": "My first satsang", "body": "Shukrana", "visibility": "public"}
    private = {**shared, "title": "Only for the Sangat", "visibility": "members"}
    items = [member.post("/api/reflections", json=data).json() for data in (shared, private)]
    assert visitor.get("/api/reflections").json() == []
    for item in items:
        approve(admin, "reflection", item)
    assert [r["title"] for r in visitor.get("/api/reflections").json()] == ["My first satsang"]
    assert len(member.get("/api/reflections").json()) == 2


@pytest.mark.parametrize(
    ("url", "expected"),
    [
        (f"https://www.youtube.com/watch?v={VIDEO}&t=10", (SongProvider.YOUTUBE, VIDEO)),
        (f"https://youtu.be/{VIDEO}?si=x", (SongProvider.YOUTUBE, VIDEO)),
        (f"https://m.youtube.com/live/{VIDEO}", (SongProvider.YOUTUBE, VIDEO)),
        (
            f"https://open.spotify.com/intl-de/track/{TRACK}?si=x",
            (SongProvider.SPOTIFY, f"track/{TRACK}"),
        ),
        (f"https://youtube.com.evil.example/watch?v={VIDEO}", None),
        (f"https://evil.example/?u=https://youtu.be/{VIDEO}", None),
        ("javascript:alert(1)", None),
        ("https://www.youtube.com/@channel", None),
        ("not a link", None),
    ],
)
def test_song_links(url, expected):
    assert parse_song_link(url) == expected


def test_songs_are_added_by_admins(admin, member, visitor):
    song = {"title": "Om Namah Shivaya", "url": f"https://youtu.be/{VIDEO}"}
    assert member.post("/api/songs", json=song).status_code == 403
    assert admin.post("/api/songs", json=song).status_code == 201
    assert admin.post("/api/songs", json=song).status_code == 409
    assert visitor.get("/api/songs").json()[0]["external_id"] == VIDEO


def test_announcements_email_only_those_who_want_them(admin, member, sign_in, outbox):
    quiet = sign_in("Quiet")
    profile = {"full_name": "Quiet", "wants_announcement_emails": False}
    assert quiet.put("/api/auth/me", json=profile).status_code == 200
    note = {"title": "Langar on Sunday", "body": "All are welcome", "send_email": True}
    created = admin.post("/api/announcements", json=note).json()
    assert created["email_recipient_count"] == 2
    assert {m["to"] for m in outbox} == {"admin@example.com", "asha@example.com"}


def test_random_reading_avoids_repeating(db, visitor):
    assert visitor.get("/api/readings/random").status_code == 404
    db.add_all(Reading(title=t, body="b", source="s") for t in ("One", "Two"))
    db.commit()
    current = visitor.get("/api/readings/random").json()
    for _ in range(8):
        following = visitor.get("/api/readings/random", params={"exclude": current["id"]}).json()
        assert following["id"] != current["id"]
        current = following
