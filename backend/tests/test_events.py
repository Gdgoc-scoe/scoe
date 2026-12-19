from datetime import timedelta

from tests.conftest import make_client, make_event, register

EVENT = {
    "slug": "gemini-study-jam",
    "title": "Gemini Study Jam",
    "summary": "Build with the Gemini API",
    "description": "Full description",
    "category": "workshop",
    "format": "hybrid",
    "venue": "Seminar Hall",
    "starts_at": "2030-02-20T10:00:00+05:30",
    "ends_at": "2030-02-20T16:00:00+05:30",
    "registration_mode": "internal",
    "capacity": 2,
    "speakers": [{"name": "A Speaker", "title": "GDE", "url": "https://example.com"}],
    "resources": [{"label": "Slides", "url": "https://example.com/slides"}],
    "is_published": False,
}


def test_seeded_calendar_is_public_and_tentative(client):
    upcoming = client.get("/api/events", params={"status": "upcoming"}).json()
    assert all(e["is_tentative"] for e in upcoming)
    slugs = {e["slug"] for e in client.get("/api/events").json()}
    assert "chapter-kickoff-2026" not in slugs  # proposed date passed, unconfirmed → hidden


def test_admin_event_lifecycle_and_registration(organizer, app_, db):
    r = organizer.post("/api/admin/events", json=EVENT)
    assert r.status_code == 201, r.text
    ev = r.json()

    anon = make_client(app_)
    assert anon.get("/api/events/gemini-study-jam").status_code == 404  # unpublished

    organizer.put(f"/api/admin/events/{ev['id']}", json={**EVENT, "is_published": True})
    detail = anon.get("/api/events/gemini-study-jam").json()
    assert detail["registration_status"] == "open" and detail["speakers"][0]["name"] == "A Speaker"
    assert anon.post("/api/events/gemini-study-jam/registration").status_code == 401

    a, b, c = (make_client(app_) for _ in range(3))
    register(a, "amy"), register(b, "ben"), register(c, "cal")
    assert a.post("/api/events/gemini-study-jam/registration").json()["is_registered"] is True
    assert a.post("/api/events/gemini-study-jam/registration").status_code == 409
    assert b.post("/api/events/gemini-study-jam/registration").status_code == 200
    full = c.post("/api/events/gemini-study-jam/registration")
    assert full.status_code == 400 and "full" in full.json()["error"]["message"]

    regs = organizer.get(f"/api/admin/events/{ev['id']}/registrations").json()
    assert [r["username"] for r in regs] == ["amy", "ben"]

    assert a.delete("/api/events/gemini-study-jam/registration").json()["is_registered"] is False
    assert c.post("/api/events/gemini-study-jam/registration").status_code == 200


def test_event_validation(organizer):
    bad = organizer.post("/api/admin/events", json={**EVENT, "ends_at": "2030-02-19T10:00:00+05:30"})
    assert bad.status_code == 422
    bad2 = organizer.post("/api/admin/events", json={**EVENT, "slug": "Not A Slug"})
    assert bad2.status_code == 422
    bad3 = organizer.post("/api/admin/events", json={**EVENT, "registration_mode": "external"})
    assert bad3.status_code == 422


def test_status_buckets_and_home(client, db):
    make_event(db, "live-now", title="Live Now Jam")
    make_event(db, "done", start_offset=timedelta(days=-10), length=timedelta(hours=3))
    assert {e["slug"] for e in client.get("/api/events", params={"status": "ongoing"}).json()} == {"live-now"}
    assert {e["slug"] for e in client.get("/api/events", params={"status": "past"}).json()} == {"done"}
    home = client.get("/api/home").json()
    assert home["upcoming"]["slug"] == "live-now"  # ongoing beats later upcoming
    assert [e["slug"] for e in home["recent"]] == ["done"]
    assert len(home["stats"]) == 6 and len(home["social"]) == 4
    assert client.get("/api/events", params={"q": "live"}).json()[0]["slug"] == "live-now"


def test_uploads_check_content(organizer, client):
    png = b"\x89PNG\r\n\x1a\n" + b"0" * 100
    r = organizer.post("/api/admin/uploads?folder=banners", files={"file": ("x.png", png, "image/png")})
    assert r.status_code == 200 and r.json()["url"].startswith("/media/banners/") and r.json()["url"].endswith(".png")
    fake = organizer.post("/api/admin/uploads?folder=banners", files={"file": ("x.png", b"<script>", "image/png")})
    assert fake.status_code == 400
    register(client, "asha")
    assert client.post("/api/admin/uploads", files={"file": ("x.png", png, "image/png")}).status_code == 403
    assert client.post("/api/me/avatar", files={"file": ("a.png", png, "image/png")}).json()["avatar_url"].startswith("/media/avatars/")
