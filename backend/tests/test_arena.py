from datetime import timedelta

from app.core.database import utcnow
from app.models import Submission
from tests.conftest import correct_answers, make_client, make_event, make_quiz, register


def test_full_participant_quiz_journey(client, app_, db):
    ev = make_event(db)
    quiz = make_quiz(db, ev, requires_registration=True)
    register(client, "asha")

    d = client.get("/api/arena/activities/quiz-1").json()
    assert d["can_start"] is False and "Register" in d["blocked_reason"]
    client.post(f"/api/events/{ev.slug}/registration")
    assert client.get("/api/arena/activities/quiz-1").json()["can_start"] is True

    session = client.post("/api/arena/activities/quiz-1/start").json()
    assert len(session["questions"]) == 3
    assert "is_correct" not in str(session)  # correct answers never reach the client

    # Resuming returns the same attempt and the same deadline
    again = client.post("/api/arena/activities/quiz-1/start").json()
    assert again["submission_id"] == session["submission_id"] and again["deadline_at"] == session["deadline_at"]

    answers = correct_answers(db, quiz)
    first_q = str(session["questions"][0]["id"])
    saved = client.put(f"/api/arena/attempts/{session['submission_id']}/answers", json={"answers": {first_q: answers[first_q]}})
    assert saved.json()["answers"] == {first_q: answers[first_q]}

    # Wrong option for another question is rejected
    bogus = client.put(f"/api/arena/attempts/{session['submission_id']}/answers", json={"answers": {first_q: 999999}})
    assert bogus.status_code == 400

    res = client.post(f"/api/arena/attempts/{session['submission_id']}/submit", json={"answers": answers}).json()
    assert res["score"] == 4 and res["max_score"] == 4 and res["points_awarded"] == 4 and res["rank"] == 1
    assert res["review"] is None  # answers stay hidden while the quiz is still running

    # No second submission, no second attempt
    assert client.post(f"/api/arena/attempts/{session['submission_id']}/submit", json={"answers": answers}).status_code == 409
    assert client.post("/api/arena/activities/quiz-1/start").status_code == 403

    board = client.get("/api/leaderboard").json()
    assert board["items"][0]["username"] == "asha" and board["items"][0]["points"] == 4
    codes = {b["code"] for b in board["items"][0]["achievements"]}
    assert {"first-steps", "perfect-score"} <= codes
    assert board["me"]["rank"] == 1
    assert client.get("/api/leaderboard", params={"board": "event", "event": ev.slug}).json()["items"][0]["points"] == 4
    assert client.get("/api/leaderboard", params={"board": "quiz"}).json()["total"] == 1
    assert client.get("/api/leaderboard", params={"board": "competition"}).json()["total"] == 0

    stats = client.get("/api/me/stats").json()
    assert stats["total_points"] == 4 and stats["rank"] == 1 and stats["events"][0]["event_slug"] == ev.slug
    assert stats["attempts"][0]["score"] == 4 and stats["history"][0]["points"] == 4


def test_scores_come_from_server_and_ties_share_rank(app_, db):
    ev = make_event(db)
    quiz = make_quiz(db, ev)
    answers = correct_answers(db, quiz)
    players = {}
    for name in ("amy", "ben", "cal"):
        c = make_client(app_)
        register(c, name)
        players[name] = c
    for name, c in players.items():
        s = c.post("/api/arena/activities/quiz-1/start").json()
        if name == "cal":
            a = {k: v for k, v in list(answers.items())[:1]}  # only the first question right
        else:
            a = answers
        # Client-sent "score" fields are ignored by the schema
        r = c.post(f"/api/arena/attempts/{s['submission_id']}/submit", json={"answers": a, "score": 999})
        assert r.status_code == 200
    rows = players["amy"].get("/api/arena/activities/quiz-1/rankings").json()
    assert [r["score"] for r in rows] == [4, 4, 1]
    assert rows[2]["rank"] == 3


def test_deadline_grades_saved_answers_only(client, db):
    ev = make_event(db)
    quiz = make_quiz(db, ev, time_limit=60)
    register(client, "asha")
    s = client.post("/api/arena/activities/quiz-1/start").json()
    answers = correct_answers(db, quiz)
    q1 = str(s["questions"][0]["id"])
    client.put(f"/api/arena/attempts/{s['submission_id']}/answers", json={"answers": {q1: answers[q1]}})

    sub = db.get(Submission, s["submission_id"])
    sub.deadline_at = utcnow() - timedelta(minutes=1)  # time runs out
    db.commit()

    late = client.put(f"/api/arena/attempts/{s['submission_id']}/answers", json={"answers": answers})
    assert late.status_code == 409 and late.json()["error"]["code"] == "time_up"
    res = client.get(f"/api/arena/attempts/{s['submission_id']}/result").json()
    assert res["status"] == "evaluated" and res["score"] == 1  # only what was saved in time


def test_review_revealed_after_activity_ends(client, db):
    ev = make_event(db)
    quiz = make_quiz(db, ev)
    register(client, "asha")
    s = client.post("/api/arena/activities/quiz-1/start").json()
    client.post(f"/api/arena/attempts/{s['submission_id']}/submit", json={"answers": correct_answers(db, quiz)})
    quiz.ends_at = utcnow() - timedelta(minutes=1)
    db.commit()
    res = client.get(f"/api/arena/attempts/{s['submission_id']}/result").json()
    assert res["review"] and all(q["correct_option_ids"] for q in res["review"])


def test_inactive_and_scheduled_activities(client, db):
    ev = make_event(db)
    make_quiz(db, ev, slug="draft", is_active=False)
    make_quiz(db, ev, slug="later", starts_at=utcnow() + timedelta(days=1))
    slugs = {a["slug"]: a["state"] for a in client.get("/api/arena/activities").json()}
    assert "draft" not in slugs and slugs["later"] == "scheduled"
    assert client.get("/api/arena/activities/draft").status_code == 404
    register(client, "asha")
    assert client.post("/api/arena/activities/later/start").status_code == 403


def test_activities_of_unpublished_events_are_hidden(client, db):
    ev = make_event(db, "secret", is_published=False)
    make_quiz(db, ev)
    assert client.get("/api/arena/activities").json() == []
