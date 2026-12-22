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
        assert organizer.put("/api/admin/live/theme", json={"quiz": {**theme["quiz"], "accent": bad}}).status_code == 422
    assert organizer.put("/api/admin/live/theme", json={"warp": {"speed": 9}}).status_code == 422

    # damaged data falls back to the defaults instead of breaking the room
    db.get(SiteSetting, "arena_theme").value = '{"warp": 5}'
    db.commit()
    assert player.get(f"/api/live/rooms/{code}").json()["theme"]["warp"]["speed"] == 1.0


def _room(app_, organizer, *players):
    room = organizer.post("/api/admin/live/rooms", json={"title": "Prompt Wars Live"}).json()
    clients = []
    for name in players:
        c = make_client(app_)
        register(c, name)
        c.post("/api/live/join", json={"code": room["code"]})
        clients.append(c)
    return room, clients


def _phase(organizer, room, phase, subphase="writing"):
    r = organizer.post(f"/api/admin/live/rooms/{room['id']}/phase", json={"phase": phase, "subphase": subphase})
    assert r.status_code == 200, r.text
    return r.json()


def _site_points(client, username):
    items = client.get("/api/leaderboard").json()["items"]
    return next((r["points"] for r in items if r["username"] == username), 0)


def test_quiz_rewards_speed(app_, organizer, db):
    from datetime import timedelta

    from app.core.database import utcnow
    from app.models.live_room import LiveRoom

    room, (asha, ben, cara) = _room(app_, organizer, "asha", "ben", "cara")
    url = f"/api/live/rooms/{room['code']}"
    questions = room["full_config"]["quiz"]["questions"]
    assert len(questions) == 10

    def at(seconds):  # this long since the first question opened
        db.expire_all()
        db.get(LiveRoom, room["id"]).phase_started_at = utcnow() - timedelta(seconds=4 + seconds)
        db.commit()

    def answer(client, index, right=True):
        choice = (questions[index]["correct"] + (0 if right else 1)) % 4
        return client.post(f"{url}/quiz/answer", json={"index": index, "choice": choice})

    assert answer(asha, 0).status_code == 400  # not started
    _phase(organizer, room, "quiz")
    state = asha.get(url).json()
    assert state["quiz"]["stage"] == "ready" and state["quiz"]["prompt"] == ""
    assert "questions" not in state["config"]["quiz"]  # players never receive the answers
    assert answer(asha, 0).status_code == 400

    at(1)
    first = answer(asha, 0)
    assert first.status_code == 200, first.text
    assert first.json()["quiz"]["prompt"] == questions[1]["prompt"]  # straight on, at their own pace
    assert first.json()["quiz"]["results"] == [True] and first.json()["my_points"] == 10
    assert answer(asha, 0).status_code == 409 and answer(asha, 5).status_code == 409
    assert ben.get(url).json()["quiz"]["index"] == 0

    at(30)  # of 150 seconds: 80% of the bonus is left
    for i in range(1, 10):
        done = answer(asha, i)
    assert done.json()["quiz"]["stage"] == "finished"
    assert done.json()["my_points"] in (179, 180)
    for i in range(10):
        assert answer(cara, i, right=False).status_code == 200
    assert cara.get(url).json()["my_points"] == 0  # fast guesses earn nothing
    at(120)
    for i in range(10):
        answer(ben, i)
    assert ben.get(url).json()["my_points"] in (119, 120)
    assert _site_points(ben, "asha") > _site_points(ben, "ben") > 0

    cfg = room["full_config"]
    changed = {**cfg, "quiz": {**cfg["quiz"], "question_seconds": 30}}
    assert organizer.patch(f"/api/admin/live/rooms/{room['id']}", json={"config": changed}).status_code == 409
    at(151)
    state = asha.get(url).json()
    assert state["quiz"]["stage"] == "done" and state["subphase"] == "results"

    _phase(organizer, room, "quiz")  # starting again starts clean, everywhere
    assert asha.get(url).json()["my_points"] == 0 == _site_points(ben, "asha")


def test_scores_reach_the_site_leaderboard_once(app_, organizer):
    room, (asha,) = _room(app_, organizer, "asha")
    url = f"/api/live/rooms/{room['code']}"
    me = asha.get("/api/auth/me").json()
    uid = me.get("id") or me["user"]["id"]
    for rnd, score in (("image_creation_1", 60), ("image_creation_2", 30)):
        _phase(organizer, room, rnd)
        assert asha.post(f"{url}/rounds/{rnd}/submit", json={"image_url": "/media/live/x.png"}).status_code == 200
        organizer.post(f"/api/admin/live/rooms/{room['id']}/score", json={"user_id": uid, "round_key": rnd, "score": score})
    assert _site_points(asha, "asha") == 90
    # a corrected score replaces the old one
    organizer.post(f"/api/admin/live/rooms/{room['id']}/score", json={"user_id": uid, "round_key": "image_creation_1", "score": 10})
    assert asha.get(url).json()["my_points"] == 40 == _site_points(asha, "asha")
    organizer.delete(f"/api/admin/live/rooms/{room['id']}")
    assert _site_points(asha, "asha") == 0


def test_import_graded_scores(app_, organizer):
    import io
    import json
    import zipfile

    room, (asha, ben) = _room(app_, organizer, "asha", "ben")
    _phase(organizer, room, "image_creation_1")
    for c in (asha, ben):
        c.post(f"/api/live/rooms/{room['code']}/rounds/image_creation_1/submit", json={"image_url": "/media/live/x.png"})
    base = f"/api/admin/live/rooms/{room['id']}"

    def load(*files):
        return organizer.post(f"{base}/scores/import", files=[("files", f) for f in files])

    exported = organizer.get(f"{base}/submissions/zip").content

    def graded(scores, manifest=False):
        """The exported ZIP with scores filled in the way a grader would."""
        out = io.BytesIO()
        with zipfile.ZipFile(io.BytesIO(exported)) as src, zipfile.ZipFile(out, "w") as dst:
            for info in src.infolist():
                data = src.read(info)
                if info.filename.endswith("meta.json" if not manifest else "manifest.json"):
                    record = json.loads(data)
                    for r in record.get("submissions", [record]):
                        r["score"] = scores.get(r["username"])
                    data = json.dumps(record).encode("utf-8-sig")
                dst.writestr(info.filename, data)
        return ("graded.zip", out.getvalue())

    assert load(("e.zip", exported)).json() == {"updated": 0, "unchanged": 0, "ungraded": 2, "problems": []}
    assert load(graded({"asha": 85})).json() == {"updated": 1, "unchanged": 0, "ungraded": 1, "problems": []}
    assert load(graded({"asha": 85, "ben": 70.4}, manifest=True)).json()["updated"] == 1
    assert _site_points(asha, "asha") == 85 and _site_points(asha, "ben") == 70
    assert load(graded({"asha": 85, "ben": 70})).json() == {"updated": 0, "unchanged": 2, "ungraded": 0, "problems": []}

    # single meta.json files work too, including ones from before the round was renamed
    records = [s for s in organizer.get(f"{base}/submissions").json()]
    asha_id = next(s["user_id"] for s in records if s["username"] == "asha")
    ben_id = next(s["user_id"] for s in records if s["username"] == "ben")
    old = {"user_id": asha_id, "display_name": "Asha", "round_key": "image_recreation", "score": 90, "max_score": 100}
    bad = {"user_id": ben_id, "display_name": "Ben", "round_key": "image_creation_1", "score": 400, "max_score": 100}
    r = load(("meta.json", json.dumps(old)), ("meta.json", json.dumps(bad))).json()
    assert r["updated"] == 1 and len(r["problems"]) == 1 and "400" in r["problems"][0]
    assert _site_points(asha, "asha") == 90 and _site_points(asha, "ben") == 70
    for wrong in ({"max_score": 10, "score": 9}, {"room_code": "OTHER1", "score": 9}, {"score": "good"}, {"user_id": "nobody", "score": 9}):
        assert load(("m.json", json.dumps({**old, **wrong}))).json()["problems"], wrong

    for junk in (("a.zip", b"nope"), ("a.json", b"{"), ("a.json", b"[]")):
        assert load(junk).status_code == 400
    assert asha.post(f"{base}/scores/import", files=[("files", ("m.json", json.dumps(old)))]).status_code == 403


def _score_two_rounds(organizer, room, client, url):
    me = client.get("/api/auth/me").json()
    uid = me.get("id") or me["user"]["id"]
    for rnd, score in (("image_creation_1", 60), ("image_creation_2", 30)):
        _phase(organizer, room, rnd)
        assert client.post(f"{url}/rounds/{rnd}/submit", json={"image_url": "/media/live/x.png"}).status_code == 200
        organizer.post(f"/api/admin/live/rooms/{room['id']}/score", json={"user_id": uid, "round_key": rnd, "score": score})


def _event_points(client, slug, username):
    items = client.get(f"/api/leaderboard?board=event&event={slug}").json()["items"]
    return next((r["points"] for r in items if r["username"] == username), 0)


def test_room_points_count_for_its_event(app_, organizer, db):
    from tests.conftest import make_event

    ev = make_event(db, slug="promptquest", title="PromptQuest")
    room, (asha,) = _room(app_, organizer, "asha")
    url = f"/api/live/rooms/{room['code']}"
    _score_two_rounds(organizer, room, asha, url)
    assert _event_points(asha, "promptquest", "asha") == 0  # not linked yet
    # linking moves points already scored onto the event's board
    r = organizer.patch(f"/api/admin/live/rooms/{room['id']}", json={"event_id": ev.id})
    assert r.status_code == 200 and r.json()["event_id"] == ev.id
    assert _event_points(asha, "promptquest", "asha") == 90 == _site_points(asha, "asha")
    # later scores keep counting for it
    me = asha.get("/api/auth/me").json()
    organizer.post(f"/api/admin/live/rooms/{room['id']}/score", json={"user_id": me.get("id") or me["user"]["id"], "round_key": "image_creation_1", "score": 10})
    assert _event_points(asha, "promptquest", "asha") == 40
    # other updates leave the link alone; null unlinks
    assert organizer.patch(f"/api/admin/live/rooms/{room['id']}", json={"is_open": False}).json()["event_id"] == ev.id
    assert organizer.patch(f"/api/admin/live/rooms/{room['id']}", json={"event_id": None}).json()["event_id"] is None
    assert _event_points(asha, "promptquest", "asha") == 0 and _site_points(asha, "asha") == 40
    assert organizer.patch(f"/api/admin/live/rooms/{room['id']}", json={"event_id": 99999}).status_code == 404


def test_reset_all_scores_in_a_room(app_, organizer):
    room, (asha, ben) = _room(app_, organizer, "asha", "ben")
    url = f"/api/live/rooms/{room['code']}"
    _score_two_rounds(organizer, room, asha, url)
    assert _site_points(asha, "asha") == 90
    r = organizer.post(f"/api/admin/live/rooms/{room['id']}/scores/reset-all")
    assert r.status_code == 200, r.text
    assert asha.get(url).json()["my_points"] == 0 == _site_points(asha, "asha")
    assert all(row["total_points"] == 0 for row in asha.get(f"{url}/leaderboard").json())
    # players stay and uploads are kept, so the rounds can be graded again
    subs = organizer.get(f"/api/admin/live/rooms/{room['id']}/submissions").json()
    assert len(subs) == 2 and all(s["score"] is None for s in subs)
    assert asha.get(url).json()["member_count"] == 2


def test_admin_clears_leaderboard(app_, organizer, admin, db):
    from tests.conftest import make_event

    ev = make_event(db, slug="promptquest", title="PromptQuest")
    room_a, (asha,) = _room(app_, organizer, "asha")
    room_b, (ben,) = _room(app_, organizer, "ben")
    organizer.patch(f"/api/admin/live/rooms/{room_a['id']}", json={"event_id": ev.id})
    _score_two_rounds(organizer, room_a, asha, f"/api/live/rooms/{room_a['code']}")
    _score_two_rounds(organizer, room_b, ben, f"/api/live/rooms/{room_b['code']}")
    assert organizer.delete("/api/admin/leaderboard").status_code == 403  # admins only
    assert admin.delete("/api/admin/leaderboard?event=nope").status_code == 404
    # one event: only points counted for it go
    assert admin.delete("/api/admin/leaderboard?event=promptquest").status_code == 200
    assert _site_points(asha, "asha") == 0 and _site_points(ben, "ben") == 90
    # everything
    assert admin.delete("/api/admin/leaderboard").status_code == 200
    assert asha.get("/api/leaderboard").json()["items"] == []
