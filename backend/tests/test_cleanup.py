"""Admins can delete events and Arena activities, including dummy data with participation."""

from app.models import Submission
from app.models.event import Event, Registration
from app.models.arena import Activity, Option, Question
from app.models.scoring import PointsEntry
from tests.conftest import correct_answers, make_event, make_quiz, register


def _play(client, db, ev, quiz):
    register(client, "asha")
    client.post(f"/api/events/{ev.slug}/registration")
    s = client.post(f"/api/arena/activities/{quiz.slug}/start").json()
    res = client.post(f"/api/arena/attempts/{s['submission_id']}/submit", json={"answers": correct_answers(db, quiz)}).json()
    assert res["points_awarded"] == 4


def test_delete_empty_event_and_activity_without_confirmation(admin, db):
    ev = make_event(db, slug="empty")
    quiz = make_quiz(db, None, slug="lonely")
    ev_id, quiz_id = ev.id, quiz.id
    assert admin.get(f"/api/admin/events/{ev.id}/delete-impact").json()["has_participation"] is False
    assert admin.delete(f"/api/admin/events/{ev.id}").status_code == 200
    assert admin.delete(f"/api/admin/activities/{quiz.id}").status_code == 200
    db.expire_all()
    assert db.get(Event, ev_id) is None and db.get(Activity, quiz_id) is None
    assert db.query(Question).count() == 0 and db.query(Option).count() == 0


def test_event_with_participation_needs_confirmation_then_removes_everything(admin, client, db):
    ev = make_event(db)
    quiz = make_quiz(db, ev)
    _play(client, db, ev, quiz)
    ev_id, quiz_id = ev.id, quiz.id

    impact = admin.get(f"/api/admin/events/{ev.id}/delete-impact").json()
    assert impact == {"registrations": 1, "activities": 1, "submissions": 1, "points_entries": impact["points_entries"],
                      "points_total": impact["points_total"], "members_affected": 1, "has_participation": True}
    assert impact["points_total"] >= 4

    blocked = admin.delete(f"/api/admin/events/{ev.id}")
    assert blocked.status_code == 409 and blocked.json()["error"]["code"] == "has_participation"

    done = admin.delete(f"/api/admin/events/{ev.id}?force=true")
    assert done.status_code == 200 and done.json()["removed"]["submissions"] == 1
    db.expire_all()
    assert db.get(Event, ev_id) is None and db.get(Activity, quiz_id) is None
    assert db.query(Registration).count() == 0 and db.query(Submission).count() == 0
    assert db.query(PointsEntry).count() == 0
    board = client.get("/api/leaderboard").json()
    assert all(r["username"] != "asha" or r["points"] == 0 for r in board["items"])


def test_activity_with_submissions_needs_confirmation(admin, client, db):
    ev = make_event(db)
    quiz = make_quiz(db, ev)
    _play(client, db, ev, quiz)
    ev_id, quiz_id = ev.id, quiz.id
    assert admin.delete(f"/api/admin/activities/{quiz.id}").status_code == 409
    assert admin.delete(f"/api/admin/activities/{quiz.id}?force=true").status_code == 200
    db.expire_all()
    assert db.get(Activity, quiz_id) is None and db.query(Submission).count() == 0
    assert db.query(PointsEntry).filter(PointsEntry.activity_id.is_(None), PointsEntry.event_id.is_(None)).count() == 0
    assert db.get(Event, ev_id) is not None  # the event itself stays


def test_only_admins_can_delete(organizer, db):
    ev = make_event(db)
    quiz = make_quiz(db, ev)
    assert organizer.get(f"/api/admin/events/{ev.id}/delete-impact").status_code == 403
    assert organizer.delete(f"/api/admin/events/{ev.id}?force=true").status_code == 403
    assert organizer.delete(f"/api/admin/activities/{quiz.id}?force=true").status_code == 403
