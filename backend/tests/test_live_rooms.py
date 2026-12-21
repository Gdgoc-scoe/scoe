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


def test_arena_theme(app_, organizer, db):
    from app.models import SiteSetting

    code = organizer.post("/api/admin/live/rooms", json={"title": "Prompt Wars Live"}).json()["code"]
    player = make_client(app_)
    register(player, "player1")
    joined = player.post("/api/live/join", json={"code": code}).json()
    assert joined["theme"]["warp"]["intensity"] == "calm"  # defaults, before anything is saved

    # organisers change it; players already in a room get it with their next update
    theme = organizer.get("/api/admin/live/theme").json()
    theme["warp"].update(speed=1.5, colors=["#112233"])
    theme["mystery"]["accent"] = "#abcdef"
    for _ in range(2):  # first save creates the row, second updates it
        assert organizer.put("/api/admin/live/theme", json=theme).status_code == 200
    state = player.get(f"/api/live/rooms/{code}").json()
    assert state["theme"] == theme

    # players cannot, and only plain hex colours are accepted (they become inline styles)
    assert player.put("/api/admin/live/theme", json=theme).status_code == 403
    for bad in ("red", "#fff", "#112233;background:url(x)", "#112233\n"):
        assert organizer.put("/api/admin/live/theme", json={"code": {**theme["code"], "accent": bad}}).status_code == 422
    assert organizer.put("/api/admin/live/theme", json={"warp": {"speed": 9}}).status_code == 422

    # damaged data falls back to the defaults instead of breaking the room
    db.get(SiteSetting, "arena_theme").value = '{"warp": 5}'
    db.commit()
    assert player.get(f"/api/live/rooms/{code}").json()["theme"]["warp"]["speed"] == 1.0
