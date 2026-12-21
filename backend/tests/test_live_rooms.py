from tests.conftest import make_client, register


def test_create_join_submit_flow(app_, organizer, db):
    # organizer creates room
    r = organizer.post("/api/admin/live/rooms", json={"title": "Prompt Wars Live"})
    assert r.status_code == 201, r.text
    room = r.json()
    code = room["code"]
    assert room["phase"] == "waiting"
    assert len(code) == 6
    assert "image_creation_1" in room["config"]
    assert "murder_mystery" in room["config"]
    assert "masterclass" in room["config"]
    assert "scoring_keywords" not in (room["config"].get("murder_mystery") or {})

    # participant joins
    player = make_client(app_)
    register(player, "player1")
    j = player.post("/api/live/join", json={"code": code})
    assert j.status_code == 200, j.text
    assert j.json()["member_count"] >= 1
    assert j.json()["phase"] == "waiting"

    # advance to image creation round 1 writing
    p = organizer.post(
        f"/api/admin/live/rooms/{room['id']}/phase",
        json={"phase": "image_creation_1", "subphase": "writing"},
    )
    assert p.status_code == 200, p.text
    assert p.json()["phase"] == "image_creation_1"
    assert p.json()["subphase"] == "writing"
    assert p.json()["phase_deadline_at"] is not None

    # image rounds require an uploaded result image (not pasted notes)
    s = player.post(
        f"/api/live/rooms/{code}/rounds/image_creation_1/submit",
        json={"content": "", "image_url": "/media/live/test-result.png"},
    )
    assert s.status_code == 200, s.text
    mine = {m["round_key"]: m for m in s.json()["my_rounds"]}
    assert mine["image_creation_1"]["submitted"] is True

    # double submit rejected
    s2 = player.post(
        f"/api/live/rooms/{code}/rounds/image_creation_1/submit",
        json={"content": "", "image_url": "/media/live/again.png"},
    )
    assert s2.status_code == 409

    # masterclass has no submit path required — just phase change
    mc = organizer.post(
        f"/api/admin/live/rooms/{room['id']}/phase",
        json={"phase": "masterclass", "subphase": "idle"},
    )
    assert mc.status_code == 200
    assert mc.json()["phase"] == "masterclass"

    # leaderboard
    lb = player.get(f"/api/live/rooms/{code}/leaderboard")
    assert lb.status_code == 200
    assert len(lb.json()) >= 1
