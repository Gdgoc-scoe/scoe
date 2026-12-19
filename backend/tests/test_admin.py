from tests.conftest import make_client, register

QUESTIONS = [
    {"prompt": "What is an LLM?", "explanation": "", "points": 1,
     "options": [{"text": "Large Language Model", "is_correct": True}, {"text": "Low Latency Mode", "is_correct": False}]},
    {"prompt": "Temperature controls…", "points": 2,
     "options": [{"text": "randomness", "is_correct": True}, {"text": "GPU heat", "is_correct": False}]},
]


def _event(organizer) -> dict:
    return organizer.post("/api/admin/events", json={
        "slug": "promptquest", "title": "PromptQuest", "starts_at": "2026-01-01T10:00:00Z",
        "ends_at": "2030-01-01T10:00:00Z", "is_published": True, "registration_mode": "internal",
    }).json()


def test_admin_journey_quiz_and_challenge(organizer, app_):
    ev = _event(organizer)

    # Configure Arena: a quiz, a judged challenge and an external ChatGPT activity
    quiz = organizer.post("/api/admin/activities", json={
        "slug": "ai-quiz", "title": "AI Quiz", "kind": "quiz", "event_id": ev["id"], "time_limit_seconds": 300,
    }).json()
    bad = organizer.put(f"/api/admin/activities/{quiz['id']}/questions", json=[{**QUESTIONS[0], "options": [
        {"text": "a", "is_correct": True}, {"text": "b", "is_correct": True}]}])
    assert bad.status_code == 422  # exactly one correct option
    q = organizer.put(f"/api/admin/activities/{quiz['id']}/questions", json=QUESTIONS).json()
    assert len(q["questions"]) == 2

    challenge = organizer.post("/api/admin/activities", json={
        "slug": "prompt-wars", "title": "Prompt Wars", "kind": "submission", "event_id": ev["id"], "max_points": 20,
        "rules": ["One entry"], "is_active": True,
    }).json()
    ext = organizer.post("/api/admin/activities", json={
        "slug": "ai-playground", "title": "AI Playground", "kind": "external", "event_id": ev["id"],
        "external_url": "http://insecure.example.com", "is_active": True,
    })
    assert ext.status_code == 422  # external links must be https

    # Quiz is still a draft → invisible; activate it
    anon = make_client(app_)
    assert {a["slug"] for a in anon.get("/api/arena/activities").json()} == {"prompt-wars"}
    organizer.put(f"/api/admin/activities/{quiz['id']}", json={**{k: quiz[k] for k in ("slug", "title", "kind", "event_id", "time_limit_seconds")}, "is_active": True})
    assert {a["slug"] for a in anon.get("/api/arena/activities", params={"event": "promptquest"}).json()} == {"prompt-wars", "ai-quiz"}

    # Participants submit
    p1, p2 = make_client(app_), make_client(app_)
    register(p1, "amy"), register(p2, "ben")
    for c, text in ((p1, "My prompt A"), (p2, "My prompt B")):
        r = c.post("/api/arena/activities/prompt-wars/submissions", json={"content": text})
        assert r.status_code == 201 and r.json()["status"] == "submitted" and r.json()["score"] is None
    assert p1.post("/api/arena/activities/prompt-wars/submissions", json={"content": "again"}).status_code == 403

    # Questions lock once attempts exist
    s = p1.post("/api/arena/activities/ai-quiz/start").json()
    assert organizer.put(f"/api/admin/activities/{quiz['id']}/questions", json=QUESTIONS).status_code == 409
    p1.post(f"/api/arena/attempts/{s['submission_id']}/submit", json={"answers": {}})

    # Evaluate & publish
    subs = organizer.get("/api/admin/submissions", params={"activity_id": challenge["id"], "status": "submitted"}).json()
    assert len(subs) == 2
    assert organizer.post("/api/admin/activities/%d/publish-results" % challenge["id"]).status_code == 409  # pending
    too_high = organizer.post(f"/api/admin/submissions/{subs[0]['id']}/evaluate", json={"score": 25})
    assert too_high.status_code == 400
    scores = {"amy": 18, "ben": 12}
    for sub in subs:
        assert organizer.post(f"/api/admin/submissions/{sub['id']}/evaluate", json={"score": scores[sub["username"]], "feedback": "Nice"}).status_code == 200

    assert anon.get("/api/arena/activities/prompt-wars/rankings").json() == []  # not published yet
    assert p1.get("/api/leaderboard", params={"board": "competition"}).json()["total"] == 0

    out = organizer.post(f"/api/admin/activities/{challenge['id']}/publish-results").json()
    assert out == {"awarded": 2, "already_awarded": 0}
    again = organizer.post(f"/api/admin/activities/{challenge['id']}/publish-results").json()
    assert again == {"awarded": 0, "already_awarded": 2}  # no double points

    board = anon.get("/api/leaderboard", params={"board": "competition"}).json()
    assert [(r["username"], r["points"]) for r in board["items"]] == [("amy", 18), ("ben", 12)]
    assert "podium" in {b["code"] for b in board["items"][0]["achievements"]}
    res = p1.get("/api/arena/activities/prompt-wars").json()["attempts"][0]
    assert res["score"] == 18 and res["feedback"] == "Nice"

    # Scores lock once points are awarded
    assert organizer.post(f"/api/admin/submissions/{subs[0]['id']}/evaluate", json={"score": 1}).status_code == 409

    overview = organizer.get("/api/admin/overview").json()
    assert overview["pending_submissions"] == 0 and overview["activities"] == 2


def test_content_management(organizer, admin, client):
    s = organizer.post("/api/admin/stats", json={"value": "12", "label": "Workshops run"}).json()
    assert any(x["label"] == "Workshops run" for x in client.get("/api/home").json()["stats"])
    organizer.put(f"/api/admin/stats/{s['id']}", json={"value": "12", "label": "Workshops run", "is_active": False})
    assert not any(x["label"] == "Workshops run" for x in client.get("/api/home").json()["stats"])

    a = organizer.post("/api/admin/announcements", json={"title": "Core team applications open", "link_url": "https://example.com"}).json()
    assert client.get("/api/home").json()["announcements"][0]["id"] == a["id"]
    assert organizer.delete(f"/api/admin/announcements/{a['id']}").status_code == 200

    assert organizer.post("/api/admin/social-links", json={"platform": "github", "handle": "@gdgoc-scoe", "url": "ftp://x"}).status_code == 422
    assert organizer.put("/api/admin/settings", json={"contact_email": "x@y.z", "campus": "SCOE"}).status_code == 403
    assert admin.put("/api/admin/settings", json={"contact_email": "gdg@example.com", "campus": "SCOE"}).status_code == 200
    assert client.get("/api/site").json()["settings"]["contact_email"] == "gdg@example.com"


def test_manual_achievements(organizer, app_):
    p = make_client(app_)
    me = register(p, "amy")
    organizer.post("/api/admin/achievements", json={"code": "speaker", "name": "Speaker", "description": "Spoke at an event", "icon": "mic"})
    assert organizer.post(f"/api/admin/users/{me['id']}/achievements/speaker").json()["message"] == "Achievement awarded"
    assert organizer.post(f"/api/admin/users/{me['id']}/achievements/speaker").json()["message"] == "Already has this achievement"
    assert p.get("/api/me/stats").json()["achievements"][0]["code"] == "speaker"
    users = organizer.get("/api/admin/users", params={"q": "amy"}).json()
    assert users["total"] == 1
