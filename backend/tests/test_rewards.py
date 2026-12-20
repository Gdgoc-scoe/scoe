from concurrent.futures import ThreadPoolExecutor

import pytest

from app.models.user import User
from app.services import scoring_service
from tests.conftest import make_client, register


def give(db, username: str, points: int, key: str, by_hand: bool = False) -> None:
    u = db.query(User).filter_by(username=username).one()
    awarder = db.query(User).filter_by(username="boss").one_or_none() if by_hand else None
    scoring_service.award(db, user_id=u.id, points=points, reason="test", source_key=key, awarded_by=awarder.id if awarder else None)
    db.commit()


def reward(admin, **kw) -> dict:
    body = {"slug": "sticker-pack", "title": "Sticker Pack", "cost": 30, "stock": 5, "per_user_limit": 1, "icon": "sticker", "is_active": True}
    body.update(kw)
    r = admin.post("/api/admin/rewards", json=body)
    assert r.status_code == 201, r.text
    return r.json()


def test_shop_lists_only_active_rewards_and_needs_no_login(client, admin):
    reward(admin)
    reward(admin, slug="hidden", title="Hidden", is_active=False)
    items = client.get("/api/rewards").json()
    assert [i["slug"] for i in items] == ["sticker-pack"]
    assert items[0]["can_redeem"] is False and items[0]["blocked_reason"] == "Sign in to redeem"


def test_redeem_holds_coins_and_stock_but_never_touches_the_leaderboard(client, admin, db):
    register(client, "asha")
    give(db, "asha", 50, "k1")
    r = reward(admin)
    before = client.get("/api/leaderboard").json()

    res = client.post(f"/api/rewards/{r['id']}/redeem", json={"note": "size M"})
    assert res.status_code == 201, res.text
    assert res.json()["status"] == "pending" and res.json()["cost"] == 30

    me = client.get("/api/rewards/me").json()
    assert me["balance"] == {"earned": 50, "held": 30, "spent": 0, "available": 20}
    shop = client.get("/api/rewards").json()[0]
    assert shop["stock"] == 4 and shop["my_active"] == 1 and shop["blocked_reason"] == "Limit reached"
    assert client.get("/api/leaderboard").json() == before  # leaderboard unchanged


def test_not_enough_points(client, admin, db):
    register(client, "asha")
    give(db, "asha", 10, "k1")
    r = reward(admin)
    res = client.post(f"/api/rewards/{r['id']}/redeem", json={})
    assert res.status_code == 409 and res.json()["error"]["code"] == "insufficient_points"
    assert client.get("/api/rewards").json()[0]["blocked_reason"] == "Need 20 more"


def test_sold_out_and_limit(app_, admin, db):
    r = reward(admin, stock=1, per_user_limit=None)
    a, b = make_client(app_), make_client(app_)
    register(a, "asha"), register(b, "ben")
    give(db, "asha", 100, "a"), give(db, "ben", 100, "b")
    assert a.post(f"/api/rewards/{r['id']}/redeem", json={}).status_code == 201
    res = b.post(f"/api/rewards/{r['id']}/redeem", json={})
    assert res.status_code == 409 and res.json()["error"]["code"] == "sold_out"


def test_per_user_limit(client, admin, db):
    register(client, "asha")
    give(db, "asha", 500, "k1")
    r = reward(admin, stock=None, per_user_limit=2)
    assert client.post(f"/api/rewards/{r['id']}/redeem", json={}).status_code == 201
    assert client.post(f"/api/rewards/{r['id']}/redeem", json={}).status_code == 201
    res = client.post(f"/api/rewards/{r['id']}/redeem", json={})
    assert res.status_code == 409 and res.json()["error"]["code"] == "limit_reached"


def test_coins_cannot_be_spent_twice(client, admin, db):
    register(client, "asha")
    give(db, "asha", 40, "k1")
    a = reward(admin, slug="a", title="Prize A", cost=30, stock=None)
    b = reward(admin, slug="b", title="Prize B", cost=30, stock=None)
    assert client.post(f"/api/rewards/{a['id']}/redeem", json={}).status_code == 201
    res = client.post(f"/api/rewards/{b['id']}/redeem", json={})
    assert res.status_code == 409 and res.json()["error"]["code"] == "insufficient_points"


def test_simultaneous_requests_cannot_overspend(client, admin, db, engine):
    if engine.dialect.name == "sqlite":
        pytest.skip("row locks are exercised on PostgreSQL (CI); SQLite serialises writes")
    register(client, "asha")
    give(db, "asha", 40, "k1")
    rewards = [reward(admin, slug=f"r{i}", title=f"Prize {i}", cost=30, stock=None) for i in range(4)]
    with ThreadPoolExecutor(4) as pool:
        codes = list(pool.map(lambda r: client.post(f"/api/rewards/{r['id']}/redeem", json={}).status_code, rewards))
    assert sorted(codes) == [201, 409, 409, 409]


def test_cancel_releases_coins_and_stock(client, admin, db):
    register(client, "asha")
    give(db, "asha", 50, "k1")
    r = reward(admin)
    red = client.post(f"/api/rewards/{r['id']}/redeem", json={}).json()
    res = client.post(f"/api/rewards/redemptions/{red['id']}/cancel")
    assert res.status_code == 200 and res.json()["status"] == "cancelled"
    assert client.get("/api/rewards/me").json()["balance"]["available"] == 50
    assert client.get("/api/rewards").json()[0]["stock"] == 5
    assert client.post(f"/api/rewards/redemptions/{red['id']}/cancel").status_code == 409


def test_members_cannot_touch_each_others_requests(app_, admin, db):
    a, b = make_client(app_), make_client(app_)
    register(a, "asha"), register(b, "ben")
    give(db, "asha", 50, "k1")
    r = reward(admin)
    red = a.post(f"/api/rewards/{r['id']}/redeem", json={}).json()
    assert b.post(f"/api/rewards/redemptions/{red['id']}/cancel").status_code == 404


def test_admin_review_approve_and_fulfil(client, admin, db):
    register(client, "asha")
    give(db, "asha", 50, "k1")
    r = reward(admin)
    red = client.post(f"/api/rewards/{r['id']}/redeem", json={"note": "size M"}).json()

    queue = admin.get("/api/admin/redemptions?status=pending").json()
    assert queue["total"] == 1 and queue["items"][0]["member"]["username"] == "asha"

    rev = admin.get(f"/api/admin/redemptions/{red['id']}").json()
    ev = rev["evidence"]
    assert ev["balance"]["earned"] == 50 and ev["stats"]["total_points"] == 50
    assert any("days old" in f for f in ev["flags"])  # brand-new account is flagged for a second look

    ok = admin.post(f"/api/admin/redemptions/{red['id']}/decision", json={"approve": True, "admin_note": "Verified"})
    assert ok.status_code == 200 and ok.json()["status"] == "approved" and ok.json()["decided_by"] == "boss"
    assert client.get("/api/rewards/me").json()["balance"] == {"earned": 50, "held": 0, "spent": 30, "available": 20}
    assert client.post(f"/api/rewards/redemptions/{red['id']}/cancel").status_code == 409  # too late to cancel

    done = admin.post(f"/api/admin/redemptions/{red['id']}/fulfil")
    assert done.status_code == 200 and done.json()["status"] == "fulfilled" and done.json()["fulfilled_at"]
    assert admin.post(f"/api/admin/redemptions/{red['id']}/decision", json={"approve": False, "admin_note": "nope"}).status_code == 409


def test_reject_needs_a_reason_and_refunds(client, admin, db):
    register(client, "asha")
    give(db, "asha", 50, "k1")
    r = reward(admin)
    red = client.post(f"/api/rewards/{r['id']}/redeem", json={}).json()
    assert admin.post(f"/api/admin/redemptions/{red['id']}/decision", json={"approve": False}).status_code == 422
    res = admin.post(f"/api/admin/redemptions/{red['id']}/decision", json={"approve": False, "admin_note": "Points came from a duplicate account"})
    assert res.status_code == 200 and res.json()["status"] == "rejected"
    me = client.get("/api/rewards/me").json()
    assert me["balance"]["available"] == 50 and me["redemptions"][0]["admin_note"].startswith("Points came")
    assert client.get("/api/rewards").json()[0]["stock"] == 5


def test_admin_cannot_approve_own_request(admin, db):
    give(db, "boss", 100, "k1")
    r = reward(admin)
    red = admin.post(f"/api/rewards/{r['id']}/redeem", json={}).json()
    res = admin.post(f"/api/admin/redemptions/{red['id']}/decision", json={"approve": True})
    assert res.status_code == 403


def test_cannot_approve_after_points_were_removed(client, admin, db):
    from app.models.scoring import PointsEntry

    register(client, "asha")
    give(db, "asha", 30, "k1")
    r = reward(admin)
    red = client.post(f"/api/rewards/{r['id']}/redeem", json={}).json()
    db.query(PointsEntry).delete()
    db.commit()
    rev = admin.get(f"/api/admin/redemptions/{red['id']}").json()
    assert any("no longer have enough" in f for f in rev["evidence"]["flags"])
    res = admin.post(f"/api/admin/redemptions/{red['id']}/decision", json={"approve": True})
    assert res.status_code == 409 and res.json()["error"]["code"] == "insufficient_points"


def test_hand_added_points_are_flagged(client, admin, db):
    register(client, "asha")
    give(db, "asha", 40, "manual-1", by_hand=True)
    r = reward(admin)
    red = client.post(f"/api/rewards/{r['id']}/redeem", json={}).json()
    ev = admin.get(f"/api/admin/redemptions/{red['id']}").json()["evidence"]
    assert ev["manual_points"] == 40
    assert any("added by hand" in f for f in ev["flags"])


def test_only_admins_manage_rewards(client, organizer):
    register(client, "asha")
    body = {"slug": "x", "title": "Xx", "cost": 1}
    assert client.post("/api/admin/rewards", json=body).status_code == 403
    assert organizer.post("/api/admin/rewards", json=body).status_code == 403
    assert organizer.get("/api/admin/redemptions").status_code == 403


def test_reward_with_history_cannot_be_deleted(client, admin, db):
    register(client, "asha")
    give(db, "asha", 50, "k1")
    r = reward(admin)
    client.post(f"/api/rewards/{r['id']}/redeem", json={})
    assert admin.delete(f"/api/admin/rewards/{r['id']}").status_code == 409
    fresh = reward(admin, slug="fresh", title="Fresh")
    assert admin.delete(f"/api/admin/rewards/{fresh['id']}").status_code == 200


def test_redeem_requires_csrf_header(app_, admin, db):
    from fastapi.testclient import TestClient

    c = make_client(app_)
    register(c, "asha")
    give(db, "asha", 50, "k1")
    r = reward(admin)
    raw = TestClient(app_)
    raw.cookies = c.cookies
    assert raw.post(f"/api/rewards/{r['id']}/redeem", json={}).status_code == 403
