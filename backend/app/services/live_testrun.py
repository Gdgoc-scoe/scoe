"""A self-playing Live Arena event for filming the site.

`create` makes a room with twelve bot players. `play` then runs every round on a short timer in a
background thread: the bots submit, get scored and answer the quiz, while the organiser's own browser
plays along (see TestRunDirector.tsx). Test-run rooms are wiped when the next one is created, which
also removes their points from the main leaderboard. Not available in production.
"""

from __future__ import annotations

import random
import secrets
import struct
import threading
import time
import zlib

from sqlalchemy import select

from app.core.database import session_factory
from app.core.security import hash_password
from app.models.live_room import LiveRoom, LiveRoomMember, RoomPhase, RoomSubphase
from app.models.user import Role, User
from app.schemas.live_room import JoinIn, LiveRoomCreate, LiveSubmitIn, PhaseUpdate, QuizAnswerIn, RoomConfig, ScoreIn
from app.services import live_room_service as svc
from app.services import live_case, storage
from app.services.test_users import require_non_production

TITLE = "Test run"
BOTS = [
    ("Riya Kulkarni", "riya_k"), ("Arjun Mehta", "arjun_m"), ("Sneha Joshi", "sneha_j"), ("Vikram Rao", "vikram_r"),
    ("Isha Deshpande", "isha_d"), ("Kunal Shah", "kunal_s"), ("Meera Nair", "meera_n"), ("Rahul Patil", "rahul_p"),
    ("Tanvi Gupta", "tanvi_g"), ("Aditya Pawar", "aditya_p"), ("Neha Kapoor", "neha_k"), ("Siddharth Jain", "sid_j"),
]
ANSWERS = {"CULPRIT": "Butler", "WEAPON": "Candlestick", "LOCATION": "Library", "MOTIVE": "Inheritance", "KEY_CLUE": "Muddy boots"}
WRONG = {"CULPRIT": "Gardener", "WEAPON": "Rope", "LOCATION": "Kitchen", "MOTIVE": "Revenge", "KEY_CLUE": "Torn letter"}

_running: set[int] = set()


def _png(rgb: tuple[int, int, int], size: int = 64) -> bytes:
    """A small solid-colour PNG, standing in for each bot's uploaded picture."""
    row = b"\x00" + bytes(rgb) * size
    def chunk(kind: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)
    head = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", head) + chunk(b"IDAT", zlib.compress(row * size)) + chunk(b"IEND", b"")


def _config(references: list[str]) -> dict:
    cfg = RoomConfig().model_dump(mode="json")
    for key, ref in zip(("image_creation_1", "image_creation_2"), references + [None, None]):
        cfg[key].update(reference_image_url=ref, view_seconds=8, write_seconds=30, chatgpt_url="https://chatgpt.com/")
    cfg["murder_mystery"].update(write_seconds=30, answer_key=ANSWERS, chatgpt_url="https://chatgpt.com/")
    cfg["masterclass"]["headline"] = "Prompting masterclass"
    cfg["quiz"].update(question_seconds=5, questions=cfg["quiz"]["questions"][:6])
    return cfg


def create(db, organiser: User, references: list[str] | None = None) -> LiveRoom:
    require_non_production()
    for old in db.scalars(select(LiveRoom).where(LiveRoom.title == TITLE)).all():
        svc.delete_room(db, old.id)
    room = svc.create_room(db, LiveRoomCreate(title=TITLE, config=RoomConfig.model_validate(_config(references or []))))
    password = hash_password(secrets.token_urlsafe(16))
    for name, username in BOTS:
        user = db.scalar(select(User).where(User.username == username))
        if not user:
            user = User(email=f"{username}@testrun.invalid", username=username, name=name, password_hash=password,
                        role=Role.participant, is_active=True)
            db.add(user)
            db.commit()
        svc.join_room(db, JoinIn(code=room.code), user)
    return room


def play(room_id: int) -> None:
    require_non_production()
    if room_id in _running:
        return
    _running.add(room_id)
    threading.Thread(target=_script, args=(room_id,), daemon=True).start()


def _script(room_id: int) -> None:
    db = session_factory()()
    try:
        room = db.get(LiveRoom, room_id)
        code = room.code
        bots = list(db.scalars(select(User).where(User.username.in_([u for _, u in BOTS]))))
        rnd = random.Random()

        def phase(p: RoomPhase, sub: RoomSubphase, wait: float) -> None:
            svc.set_phase(db, room_id, PhaseUpdate(phase=p, subphase=sub))
            time.sleep(wait)

        def staggered(action, spread: float) -> None:
            start = time.monotonic()
            for at, bot in sorted((rnd.uniform(2, spread), b) for b in bots):
                time.sleep(max(0.0, at - (time.monotonic() - start)))
                try:
                    action(bot)
                except Exception:  # one bot failing must not stop the show
                    db.rollback()

        def results(round_key: str) -> None:
            for sub in svc.list_submissions(db, room_id, round_key):
                if sub.score is None:
                    svc.score_submission(db, room_id, ScoreIn(user_id=sub.user_id, round_key=round_key, score=rnd.randint(35, 95)))

        time.sleep(6)  # the lobby, while the organiser's browser lands
        for key, p in (("image_creation_1", RoomPhase.image_creation_1), ("image_creation_2", RoomPhase.image_creation_2)):
            phase(p, RoomSubphase.idle, 4)
            phase(p, RoomSubphase.reveal, 7)
            svc.set_phase(db, room_id, PhaseUpdate(phase=p, subphase=RoomSubphase.writing))
            image = lambda: storage.save_image(_png((rnd.randint(40, 255), rnd.randint(40, 255), rnd.randint(40, 255))), "live")
            staggered(lambda b: svc.submit(db, code, key, LiveSubmitIn(image_url=image()), b), 12)
            time.sleep(3)
            results(key)
            phase(p, RoomSubphase.results, 8)

        phase(RoomPhase.masterclass, RoomSubphase.idle, 8)

        phase(RoomPhase.murder_mystery, RoomSubphase.idle, 4)
        svc.set_phase(db, room_id, PhaseUpdate(phase=RoomPhase.murder_mystery, subphase=RoomSubphase.writing))
        def accuse(bot: User) -> None:
            lines = [f"ROOM: {code}", f"PLAYER: {bot.username}", f"TEAM_NAME: Team {bot.name.split()[0]}", f"TEAM_MEMBERS: {bot.name}"]
            for q in live_case.FORM:
                if q["multi"]:
                    picks = [o for o in q["options"] if (o in q["answer"]) == (rnd.random() < 0.8)]
                else:
                    picks = q["answer"] if rnd.random() < 0.65 else [rnd.choice(q["options"])]
                lines.append(f"{q['key']}: {live_case.SEP.join(picks)}")
            svc.submit(db, code, "murder_mystery", LiveSubmitIn(content="\n".join(lines)), bot)
        staggered(accuse, 16)
        time.sleep(3)
        results("murder_mystery")
        phase(RoomPhase.murder_mystery, RoomSubphase.results, 8)

        phase(RoomPhase.quiz, RoomSubphase.idle, 4)
        svc.set_phase(db, room_id, PhaseUpdate(phase=RoomPhase.quiz, subphase=RoomSubphase.writing))
        quiz = svc._quiz_config(svc.normalize_config(db.get(LiveRoom, room_id).config))
        time.sleep(4.5)  # the lead-in
        # Bots race in parallel, each with their own session.
        threads = [threading.Thread(target=_bot_quiz, args=(room_id, code, b.id, quiz, rnd.random())) for b in bots]
        for t in threads:
            t.start()
        for t in threads:
            t.join()
        time.sleep(2.5)
        phase(RoomPhase.quiz, RoomSubphase.results, 9)
        phase(RoomPhase.finished, RoomSubphase.idle, 0)
    finally:
        _running.discard(room_id)
        db.close()


def _bot_quiz(room_id: int, code: str, user_id, quiz, seed: float) -> None:
    db = session_factory()()
    rnd = random.Random(seed)
    try:
        bot = db.get(User, user_id)
        for i, q in enumerate(quiz.questions):
            time.sleep(rnd.uniform(1.2, 3.2))
            choice = q.correct if rnd.random() < 0.7 else (q.correct + 1) % 4
            try:
                svc.answer_quiz(db, code, QuizAnswerIn(index=i, choice=choice), bot)
            except Exception:
                db.rollback()
                return
    finally:
        db.close()
