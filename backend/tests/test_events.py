from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta

from app.core.security import now
from app.routers.events import PACIFIC, weeks_later


def event(**changes):
    start = now() + timedelta(days=3)
    return {
        "kind": "satsang",
        "format": "hybrid",
        "title": "Satsang at home",
        "starts_at": start.isoformat(),
        "ends_at": (start + timedelta(hours=2)).isoformat(),
        "venue": "Sharma residence",
        "address": "1 Private Street",
        "parking_notes": "Park on the left",
        "meeting_url": "https://zoom.us/j/123?pwd=secret",
        "seva_needs": [{"title": "Chai prasad", "people_needed": 1}],
        **changes,
    }


def create(client, **changes):
    response = client.post("/api/events", json=event(**changes))
    assert response.status_code == 201, response.text
    return response.json()


def test_visitors_never_receive_the_location_or_link(admin, member, visitor):
    created = create(admin)[0]
    member.put(f"/api/seva/{created['seva_needs'][0]['id']}/signup", json={})
    for path in ("/api/events", f"/api/events/{created['id']}"):
        body = visitor.get(path)
        assert body.status_code == 200
        assert "Satsang at home" in body.text
        for secret in ("Private Street", "Sharma", "secret", "Park on", "Asha", "Admin"):
            assert secret not in body.text
    assert member.get(f"/api/events/{created['id']}").json()["address"] == "1 Private Street"


def test_member_hosted_event_needs_approval(admin, member, visitor, sign_in):
    other = sign_in("Other")
    hosted = create(member)[0]
    path = f"/api/events/{hosted['id']}"
    assert hosted["status"] == "pending"
    assert visitor.get(path).status_code == other.get(path).status_code == 404
    assert member.get(path).status_code == 200

    decision = admin.post(f"/api/admin/review/event/{hosted['id']}", json={"decision": "approved"})
    assert decision.status_code == 204
    assert visitor.get(path).status_code == 200


def test_capacity_counts_guests_and_allows_changes(admin, member, sign_in):
    other = sign_in("Other")
    path = f"/api/events/{create(admin, capacity=5)[0]['id']}/rsvp"
    assert member.put(path, json={"party_size": 3}).json()["attending_count"] == 3
    refused = other.put(path, json={"party_size": 3})
    assert refused.status_code == 409
    assert "2 places" in refused.json()["detail"]
    assert member.put(path, json={"party_size": 5}).json()["attending_count"] == 5
    assert member.delete(path).json()["attending_count"] == 0


def test_two_people_cannot_take_the_same_last_place(admin, sign_in):
    created = create(admin, capacity=1)[0]
    people = [sign_in(f"Person{n}") for n in range(4)]
    seva = f"/api/seva/{created['seva_needs'][0]['id']}/signup"
    rsvp = f"/api/events/{created['id']}/rsvp"
    for path in (rsvp, seva):
        with ThreadPoolExecutor(4) as pool:
            codes = list(pool.map(lambda c, p=path: c.put(p, json={}).status_code, people))
        assert sorted(codes) == [200, 409, 409, 409]


def test_cancelled_events_close_rsvps(admin, member):
    path = f"/api/events/{create(admin)[0]['id']}"
    assert member.post(f"{path}/cancel").status_code == 403
    assert admin.post(f"{path}/cancel").json()["cancelled"] is True
    assert member.put(f"{path}/rsvp", json={}).status_code == 409


def test_editing_an_event_keeps_seva_signups(admin, member):
    created = create(admin)[0]
    member.put(f"/api/seva/{created['seva_needs'][0]['id']}/signup", json={})
    edited = admin.put(f"/api/events/{created['id']}", json=event(title="New title")).json()
    assert edited["title"] == "New title"
    assert edited["seva_needs"][0]["volunteers"] == ["Asha"]


def test_weekly_series_is_for_admins(admin, member):
    assert len(create(admin, repeat_weeks=4)) == 4
    refused = member.post("/api/events", json=event(repeat_weeks=4))
    assert refused.status_code == 403


def test_weekly_series_keeps_portland_time_across_daylight_saving():
    before = datetime(2027, 3, 8, 17, 40, tzinfo=PACIFIC)
    after = weeks_later(before, 1)
    assert (after.hour, after.minute) == (17, 40)
    assert after.utcoffset() != before.utcoffset()


def test_meeting_link_must_be_a_web_address(admin):
    bad = admin.post("/api/events", json=event(meeting_url="javascript:alert(1)"))
    assert bad.status_code == 422
