"""Live Arena room sync — join by code, phase machine, submissions, quiz, scores."""

from __future__ import annotations

import io
import json
import re
import secrets
import string
import zipfile
from collections.abc import Iterator
from datetime import timedelta
from pathlib import Path
from typing import BinaryIO
from uuid import UUID

import httpx
from pydantic import ValidationError
from sqlalchemy import delete, func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import utcnow
from app.core.errors import AppError, bad_request, conflict, forbidden, not_found
from app.models.content import SiteSetting
from app.models.event import Event
from app.models.live_room import LiveRoom, LiveRoomMember, LiveRoundSubmission, RoomPhase, RoomSubphase
from app.models.scoring import PointsEntry
from app.models.user import User
from app.schemas.live_room import (
    QUIZ,
    ROUND_KEYS,
    ArenaTheme,
    JoinIn,
    LeaderboardRow,
    LiveRoomAdmin,
    LiveRoomCreate,
    LiveRoomState,
    LiveRoomUpdate,
    LiveSubmissionAdmin,
    LiveSubmitIn,
    MyRoundStatus,
    PhaseUpdate,
    QuizAnswerIn,
    QuizConfig,
    RoomConfig,
    RoundKey,
    ScoreImportOut,
    ScoreIn,
)
from app.services import live_quiz

# phase → round_key for playable challenges
PHASE_TO_ROUND: dict[RoomPhase, RoundKey] = {
    RoomPhase.image_creation_1: "image_creation_1",
    RoomPhase.image_creation_2: "image_creation_2",
    RoomPhase.murder_mystery: "murder_mystery",
}

# ZIP folder layout: event / round
ROUND_ZIP_PATH: dict[str, tuple[str, str]] = {
    "image_creation_1": ("image_creation", "round_01"),
    "image_creation_2": ("image_creation", "round_02"),
    "murder_mystery": ("murder_mystery", "round_01"),
}

_LEGACY_ROUND = {
    "image_recreation": "image_creation_1",
    "prompt_rescue": "murder_mystery",
}

_DEFAULT_TITLES = {
    "image_creation_1": "Image-Creation-Round-1",
    "image_creation_2": "Image-Creation-Round-2",
    "murder_mystery": "Murder-Mystery",
}


def _default_config() -> dict:
    return RoomConfig().model_dump(mode="json")


def normalize_config(raw: dict | None) -> dict:
    """Merge stored JSON with defaults; remap legacy round keys."""
    raw = dict(raw or {})
    if "image_recreation" in raw and "image_creation_1" not in raw:
        block = dict(raw.pop("image_recreation") or {})
        raw["image_creation_1"] = block
    if "prompt_rescue" in raw and "murder_mystery" not in raw:
        block = dict(raw.pop("prompt_rescue") or {})
        # map old dual-image fields into single reveal assets when present
        if not block.get("reference_image_url") and block.get("corrupted_image_url"):
            block["reference_image_url"] = block.get("corrupted_image_url")
        if not block.get("reveal_image_url") and block.get("original_image_url"):
            block["reveal_image_url"] = block.get("original_image_url")
        raw["murder_mystery"] = block
    base = _default_config()
    for key, default_block in base.items():
        incoming = raw.get(key)
        if isinstance(incoming, dict) and isinstance(default_block, dict):
            merged = {**default_block, **incoming}
            base[key] = merged
        elif incoming is not None:
            base[key] = incoming
    return base


def _gen_code(db: Session) -> str:
    alphabet = string.ascii_uppercase + string.digits
    for _ in range(40):
        code = "".join(secrets.choice(alphabet) for _ in range(6))
        if not db.scalar(select(LiveRoom.id).where(LiveRoom.code == code)):
            return code
    raise AppError(500, "code_exhausted", "Could not allocate a room code")


def _public_config(cfg: dict) -> dict:
    """Strip scoring keywords and quiz questions from participant-facing payload."""
    out: dict = {}
    for key, block in cfg.items():
        if isinstance(block, dict):
            cleaned = dict(block)
            cleaned.pop("scoring_keywords", None)
            cleaned.pop("answer_key", None)
            if key == QUIZ:
                cleaned["question_count"] = len(cleaned.pop("questions", []))
            out[key] = cleaned
        else:
            out[key] = block
    return out


def _member_count(db: Session, room_id: int) -> int:
    return int(db.scalar(select(func.count()).select_from(LiveRoomMember).where(LiveRoomMember.room_id == room_id)) or 0)


def _my_rounds(db: Session, room_id: int, user_id: UUID, quiz_score: int | None, quiz_max: int) -> list[MyRoundStatus]:
    rows = db.scalars(
        select(LiveRoundSubmission).where(
            LiveRoundSubmission.room_id == room_id, LiveRoundSubmission.user_id == user_id
        )
    ).all()
    by_key = {_LEGACY_ROUND.get(r.round_key, r.round_key): r for r in rows}
    out: list[MyRoundStatus] = []
    for key in ROUND_KEYS:
        sub = by_key.get(key)
        out.append(
            MyRoundStatus(
                round_key=key,
                submitted=sub is not None,
                score=sub.score if sub else None,
                max_score=sub.max_score if sub else None,
            )
        )
    out.append(MyRoundStatus(round_key=QUIZ, submitted=quiz_score is not None, score=quiz_score, max_score=quiz_max))
    return out


def _quiz_config(cfg: dict) -> QuizConfig:
    try:
        return QuizConfig.model_validate(cfg.get(QUIZ) or {})
    except ValidationError:
        return QuizConfig()


def _quiz_entries(db: Session, room_id: int, user_id: UUID | None = None) -> dict[UUID, LiveRoundSubmission]:
    q = select(LiveRoundSubmission).where(LiveRoundSubmission.room_id == room_id, LiveRoundSubmission.round_key == QUIZ)
    if user_id:
        q = q.where(LiveRoundSubmission.user_id == user_id)
    return {s.user_id: s for s in db.scalars(q)}


def _my_points(db: Session, room_id: int, user_id: UUID) -> int:
    m = db.scalar(
        select(LiveRoomMember).where(LiveRoomMember.room_id == room_id, LiveRoomMember.user_id == user_id)
    )
    return m.total_points if m else 0


THEME_KEY = "arena_theme"


def get_theme(db: Session) -> ArenaTheme:
    row = db.get(SiteSetting, THEME_KEY)
    if not row or not row.value:
        return ArenaTheme()
    try:
        return ArenaTheme.model_validate_json(row.value)
    except ValidationError:
        # Saved by another version of the app. A default look beats a broken room mid-event.
        return ArenaTheme()


def save_theme(db: Session, theme: ArenaTheme) -> ArenaTheme:
    row = db.get(SiteSetting, THEME_KEY)
    if row:
        row.value = theme.model_dump_json()
    else:
        db.add(SiteSetting(key=THEME_KEY, value=theme.model_dump_json()))
    db.commit()
    return theme


def to_state(db: Session, room: LiveRoom, user: User | None) -> LiveRoomState:
    cfg = normalize_config(room.config)
    now = utcnow()
    quiz = _quiz_config(cfg)
    entry = _quiz_entries(db, room.id, user.id).get(user.id) if user else None
    quiz_state = live_quiz.state(room, quiz, live_quiz.read_answers(entry.content) if entry else [], now)
    return LiveRoomState(
        id=room.id,
        code=room.code,
        title=room.title,
        is_open=room.is_open,
        phase=room.phase,
        # A finished quiz shows its results by itself.
        subphase=RoomSubphase.results if quiz_state and quiz_state.stage == "done" else room.subphase,
        phase_started_at=room.phase_started_at,
        phase_deadline_at=room.phase_deadline_at,
        server_now=now,
        member_count=_member_count(db, room.id),
        config=_public_config(cfg),
        my_rounds=_my_rounds(db, room.id, user.id, entry.score if entry else None, live_quiz.max_score(quiz)) if user else [],
        my_points=_my_points(db, room.id, user.id) if user else 0,
        quiz=quiz_state,
        theme=get_theme(db),
    )


def to_admin(db: Session, room: LiveRoom) -> LiveRoomAdmin:
    base = to_state(db, room, None)
    payload = base.model_dump()
    payload.update(created_at=room.created_at, full_config=normalize_config(room.config), event_id=room.event_id)
    return LiveRoomAdmin(**payload)


def get_by_code(db: Session, code: str) -> LiveRoom:
    room = db.scalar(select(LiveRoom).where(LiveRoom.code == code.strip().upper()))
    if not room:
        raise not_found("Room")
    return room


def list_rooms(db: Session) -> list[LiveRoom]:
    return list(db.scalars(select(LiveRoom).order_by(LiveRoom.created_at.desc())).all())


def create_room(db: Session, data: LiveRoomCreate) -> LiveRoom:
    cfg = (data.config or RoomConfig()).model_dump(mode="json")
    room = LiveRoom(
        code=_gen_code(db),
        title=data.title.strip(),
        config=cfg,
        is_open=True,
        phase=RoomPhase.waiting,
        subphase=RoomSubphase.idle,
        event_id=_valid_event(db, data.event_id),
    )
    db.add(room)
    db.commit()
    db.refresh(room)
    return room


def update_room(db: Session, room_id: int, data: LiveRoomUpdate) -> LiveRoom:
    room = db.get(LiveRoom, room_id)
    if not room:
        raise not_found("Room")
    if data.title is not None:
        room.title = data.title.strip()
    if data.is_open is not None:
        room.is_open = data.is_open
    if data.config is not None:
        new = data.config.model_dump(mode="json")
        quiz = _quiz_config(normalize_config(room.config))
        if live_quiz.running(room, quiz, utcnow()) and new[QUIZ] != quiz.model_dump(mode="json"):
            raise conflict("quiz_running", "The quiz is running. Change its questions after it ends")
        room.config = new
    if "event_id" in data.model_fields_set and data.event_id != room.event_id:
        room.event_id = _valid_event(db, data.event_id)
        # Points already scored in the room move to the new event's board.
        db.execute(update(PointsEntry).where(PointsEntry.source_key.like(_points_prefix(room) + "%"))
                   .values(event_id=room.event_id).execution_options(synchronize_session=False))
    db.commit()
    db.refresh(room)
    return room


def _valid_event(db: Session, event_id: int | None) -> int | None:
    if event_id is not None and not db.get(Event, event_id):
        raise not_found("Event")
    return event_id


def set_phase(db: Session, room_id: int, data: PhaseUpdate) -> LiveRoom:
    room = db.get(LiveRoom, room_id)
    if not room:
        raise not_found("Room")
    now = utcnow()
    room.phase = data.phase
    room.subphase = data.subphase
    room.phase_started_at = now
    room.phase_deadline_at = None

    round_key = PHASE_TO_ROUND.get(data.phase)
    cfg = normalize_config(room.config)
    if round_key and data.subphase in (RoomSubphase.reveal, RoomSubphase.writing):
        block = cfg.get(round_key) or {}
        seconds = int(block.get("view_seconds" if data.subphase == RoomSubphase.reveal else "write_seconds") or 20)
        room.phase_deadline_at = now + timedelta(seconds=seconds)
    elif data.phase == RoomPhase.quiz and data.subphase == RoomSubphase.writing:
        # A fresh start: scores from an earlier run of the quiz in this room do not carry over.
        room.phase_deadline_at = now + timedelta(seconds=live_quiz.LEAD_SECONDS + live_quiz.limit_seconds(_quiz_config(cfg)))
        for entry in _quiz_entries(db, room.id).values():
            db.delete(entry)
            _refresh_points(db, room, _member(db, room.id, entry.user_id))

    db.commit()
    db.refresh(room)
    return room


def join_room(db: Session, data: JoinIn, user: User) -> LiveRoom:
    room = get_by_code(db, data.code)
    existing = db.scalar(
        select(LiveRoomMember).where(LiveRoomMember.room_id == room.id, LiveRoomMember.user_id == user.id)
    )
    if existing:
        return room
    if room.phase == RoomPhase.finished:
        raise forbidden("This room is closed")
    if not room.is_open:
        raise forbidden("This room is not accepting new players")
    db.add(
        LiveRoomMember(
            room_id=room.id,
            user_id=user.id,
            display_name=user.name or user.username,
        )
    )
    db.commit()
    return room


def leaderboard(db: Session, code: str, user: User | None) -> list[LeaderboardRow]:
    room = get_by_code(db, code)
    members = db.scalars(select(LiveRoomMember).where(LiveRoomMember.room_id == room.id)).all()
    members = sorted(members, key=lambda m: (-m.total_points, m.joined_at))
    users = {
        u.id: u
        for u in db.scalars(select(User).where(User.id.in_([m.user_id for m in members]))).all()
    } if members else {}
    rows: list[LeaderboardRow] = []
    prev_pts: int | None = None
    rank = 0
    for i, m in enumerate(members, start=1):
        if prev_pts is None or m.total_points != prev_pts:
            rank = i
            prev_pts = m.total_points
        u = users.get(m.user_id)
        rows.append(
            LeaderboardRow(
                rank=rank,
                user_id=m.user_id,
                display_name=m.display_name,
                username=u.username if u else None,
                total_points=m.total_points,
                is_me=bool(user and user.id == m.user_id),
            )
        )
    return rows


def _member(db: Session, room_id: int, user_id: UUID) -> LiveRoomMember | None:
    return db.scalar(select(LiveRoomMember).where(LiveRoomMember.room_id == room_id, LiveRoomMember.user_id == user_id))


def _points_prefix(room: LiveRoom) -> str:
    return f"live:{room.code}:user:"


def _points_key(room: LiveRoom, user_id: UUID | str) -> str:
    return f"{_points_prefix(room)}{user_id}"


def _refresh_points(db: Session, room: LiveRoom, member: LiveRoomMember | None) -> None:
    """Add up a player's round scores and mirror the total in the points ledger.

    One ledger entry per player and room, saved together with the score itself, so the site
    leaderboard can never disagree with the room or count a round twice. The caller commits.
    """
    if not member:
        return
    db.flush()
    member.total_points = int(
        db.scalar(
            select(func.coalesce(func.sum(LiveRoundSubmission.score), 0)).where(
                LiveRoundSubmission.room_id == room.id, LiveRoundSubmission.user_id == member.user_id
            )
        )
        or 0
    )
    key = _points_key(room, member.user_id)
    entry = db.scalar(select(PointsEntry).where(PointsEntry.source_key == key))
    if not entry and member.total_points:
        try:
            with db.begin_nested():
                db.add(PointsEntry(user_id=member.user_id, points=member.total_points, event_id=room.event_id,
                                   reason=f"Live Arena: {room.title}"[:200], source_key=key))
            return
        except IntegrityError:  # scored twice at the same moment
            entry = db.scalar(select(PointsEntry).where(PointsEntry.source_key == key))
    if entry and entry.points != member.total_points:
        entry.points = member.total_points
        entry.created_at = utcnow()
    if entry:
        entry.event_id = room.event_id


def _require_member(db: Session, room: LiveRoom, user: User) -> LiveRoomMember:
    m = _member(db, room.id, user.id)
    if not m:
        raise forbidden("Join the room first")
    return m


CASE_FIELDS = ("ROOM", "PLAYER", "CULPRIT", "WEAPON", "LOCATION", "MOTIVE", "KEY_CLUE")
GRADED_FIELDS = CASE_FIELDS[2:]


def parse_case(content: str) -> dict[str, str]:
    """The murder mystery answer block, line by line: {"CULPRIT": "...", ...}."""
    out = {k: "" for k in CASE_FIELDS}
    for line in (content or "").splitlines():
        key, sep, value = line.partition(":")
        key = key.strip().upper().replace(" ", "_")
        if sep and key in out:
            out[key] = value.strip()
    return out


def _score_case(content: str, block: dict, room: LiveRoom, now) -> int | None:
    """Right answers, plus a bonus for filing early that grows with how many are right."""
    key = {k.upper(): v for k, v in (block.get("answer_key") or {}).items() if str(v).strip()}
    graded = [f for f in GRADED_FIELDS if f in key]
    if not graded:
        return None
    given = parse_case(content)
    right = sum(
        any(a.strip().lower() and a.strip().lower() in given[f].lower() for a in str(key[f]).split("|"))
        for f in graded
    )
    share = right / len(graded)
    max_points = int(block.get("max_points") or 100)
    left = 0.0
    if room.phase_deadline_at and room.phase_started_at:
        total = (room.phase_deadline_at - room.phase_started_at).total_seconds()
        left = max(0.0, min(1.0, (room.phase_deadline_at - now).total_seconds() / total)) if total > 0 else 0.0
    return round(max_points * share + int(block.get("speed_bonus") or 0) * share * left)


def _auto_score_keywords(content: str, keywords: list[str], max_points: int) -> int | None:
    if not keywords:
        return None
    text = content.lower()
    hits = sum(1 for k in keywords if k.strip() and k.strip().lower() in text)
    if hits == 0:
        return 0
    return min(max_points, int(round((hits / len(keywords)) * max_points)))


def submit(db: Session, code: str, round_key: RoundKey, data: LiveSubmitIn, user: User) -> LiveRoomState:
    room = get_by_code(db, code)
    _require_member(db, room, user)

    expected = next((phase for phase, key in PHASE_TO_ROUND.items() if key == round_key), None)
    if expected is None or room.phase != expected or room.subphase != RoomSubphase.writing:
        raise bad_request("not_accepting", "Submissions are not open for this round right now")

    now = utcnow()
    if room.phase_deadline_at and now > room.phase_deadline_at + timedelta(seconds=5):
        raise bad_request("deadline", "The writing window has closed")

    notes = data.content.strip()
    if round_key in ("image_creation_1", "image_creation_2") and not data.image_url:
        raise bad_request("need_image", "Upload your result image for this round")
    if round_key == "murder_mystery" and not notes:
        raise bad_request("need_answer", "Paste your structured answer block")

    existing = db.scalar(
        select(LiveRoundSubmission).where(
            LiveRoundSubmission.room_id == room.id,
            LiveRoundSubmission.user_id == user.id,
            LiveRoundSubmission.round_key == round_key,
        )
    )
    if existing:
        raise conflict("already_submitted", "You already submitted for this round")

    cfg = normalize_config(room.config)
    block = cfg.get(round_key) or {}
    max_points = int(block.get("max_points") or 100)
    score: int | None = None
    # Image rounds: ignore accidental pasted notes — proof is the image only.
    if round_key in ("image_creation_1", "image_creation_2"):
        notes = ""
    if round_key == "murder_mystery":
        max_points += int(block.get("speed_bonus") or 0)
        score = _score_case(notes, block, room, now)
    if score is None and notes and (block.get("scoring_keywords") or []):
        score = _auto_score_keywords(notes, list(block.get("scoring_keywords") or []), max_points)

    sub = LiveRoundSubmission(
        room_id=room.id,
        user_id=user.id,
        round_key=round_key,
        content=notes,
        image_url=str(data.image_url) if data.image_url else None,
        link_url=str(data.link_url) if data.link_url else None,
        score=score,
        max_score=max_points,
        scored_at=utcnow() if score is not None else None,
    )
    db.add(sub)
    if score is not None:
        _refresh_points(db, room, _member(db, room.id, user.id))
    db.commit()
    db.refresh(room)
    return to_state(db, room, user)


def score_submission(db: Session, room_id: int, data: ScoreIn) -> LiveRoom:
    room = db.get(LiveRoom, room_id)
    if not room:
        raise not_found("Room")
    sub = db.scalar(
        select(LiveRoundSubmission).where(
            LiveRoundSubmission.room_id == room_id,
            LiveRoundSubmission.user_id == data.user_id,
            LiveRoundSubmission.round_key == data.round_key,
        )
    )
    if not sub:
        raise not_found("Submission")
    if data.score > sub.max_score:
        raise bad_request("score_range", f"Score cannot exceed {sub.max_score}")

    member = _member(db, room_id, data.user_id)
    if not member:
        raise not_found("Member")

    sub.score = data.score
    sub.scored_at = utcnow()
    _refresh_points(db, room, member)
    db.commit()
    db.refresh(room)
    return room


def answer_quiz(db: Session, code: str, data: QuizAnswerIn, user: User) -> LiveRoomState:
    """The player's next answer. Each one is final, and the last one stops their clock."""
    now = utcnow()
    room = get_by_code(db, code)
    member = _require_member(db, room, user)
    quiz = _quiz_config(normalize_config(room.config))
    used = live_quiz.seconds_in(room, now) if live_quiz.running(room, quiz, now) else -1
    if used < 0:
        raise bad_request("not_open", "The quiz is not open right now")

    entry = db.scalar(
        select(LiveRoundSubmission)
        .where(
            LiveRoundSubmission.room_id == room.id,
            LiveRoundSubmission.user_id == user.id,
            LiveRoundSubmission.round_key == QUIZ,
        )
        .with_for_update()
    )
    answers = live_quiz.read_answers(entry.content) if entry else []
    if data.index != len(answers) or data.index >= len(quiz.questions):
        raise conflict("already_answered", "You already answered this question")
    answers.append(data.choice)
    if not entry:
        entry = LiveRoundSubmission(room_id=room.id, user_id=user.id, round_key=QUIZ)
        db.add(entry)
    entry.content = json.dumps({"answers": answers, "seconds": round(used, 1)})
    entry.score = live_quiz.score(quiz, answers, used)
    entry.max_score = live_quiz.max_score(quiz)
    entry.scored_at = utcnow()
    try:
        _refresh_points(db, room, member)
        db.commit()
    except IntegrityError:  # a double tap on the first question
        db.rollback()
        raise conflict("already_answered", "You already answered this question") from None
    return to_state(db, room, user)


# ---- importing graded scores ----

MAX_SCORE_FILES = 5000
MAX_SCORE_FILE_BYTES = 5 * 1024 * 1024


def _score_records(files: list[tuple[str, BinaryIO]]) -> Iterator[dict]:
    """Every record in the uploaded files: graded ZIPs, meta.json files, a manifest.json, or the image grader's list."""

    def parse(name: str, raw: bytes) -> Iterator[dict]:
        try:
            data = json.loads(raw.decode("utf-8-sig"))
        except ValueError:
            raise bad_request("bad_json", f"{name} is not valid JSON") from None
        if isinstance(data, dict) and isinstance(data.get("submissions"), list):
            data = data["submissions"]
        for record in data if isinstance(data, list) else [data]:
            if isinstance(record, dict) and ("user_id" in record or "username" in record):
                yield record

    def read(name: str, stream) -> bytes:
        raw = stream.read(MAX_SCORE_FILE_BYTES + 1)
        if len(raw) > MAX_SCORE_FILE_BYTES:
            raise bad_request("file_too_large", f"{name} is too large to be a score file")
        return raw

    for name, stream in files:
        if not name.lower().endswith(".zip"):
            yield from parse(name, read(name, stream))
            continue
        try:
            with zipfile.ZipFile(stream) as zf:
                inside = [i for i in zf.infolist() if i.filename.lower().endswith(".json") and "__MACOSX" not in i.filename]
                if len(inside) > MAX_SCORE_FILES:
                    raise bad_request("too_many_files", f"{name} has too many files")
                for info in inside:
                    with zf.open(info) as f:
                        yield from parse(info.filename, read(info.filename, f))
        except (zipfile.BadZipFile, NotImplementedError, RuntimeError):
            raise bad_request("bad_zip", f"{name} is not a readable ZIP file") from None


def _whole_score(value: object) -> int | None:
    """85, 85.0, 84.6 and "85" are fine; anything else is not a score."""
    if isinstance(value, bool):
        return None
    try:
        return int(float(value) + 0.5)  # type: ignore[arg-type]
    except (TypeError, ValueError, OverflowError):
        return None


def reset_scores(db: Session, room_id: int, round_key: str) -> int:
    """Clear every score for one round, so it can be graded again. Entries stay; totals follow."""
    room = db.get(LiveRoom, room_id)
    if not room:
        raise not_found("Room")
    keys = [round_key] + [old for old, new in _LEGACY_ROUND.items() if new == round_key]
    subs = list(db.scalars(select(LiveRoundSubmission).where(
        LiveRoundSubmission.room_id == room_id, LiveRoundSubmission.round_key.in_(keys), LiveRoundSubmission.score.is_not(None)
    )))
    for s in subs:
        s.score = None
        s.scored_at = None
    for uid in {s.user_id for s in subs}:
        _refresh_points(db, room, _member(db, room_id, uid))
    db.commit()
    return len(subs)


def reset_room(db: Session, room_id: int) -> int:
    """Clear every score in the room: all rounds, every player's total, and the room's points on the
    site leaderboard. Players stay in the room and their uploads are kept, so rounds can be graded again."""
    room = db.get(LiveRoom, room_id)
    if not room:
        raise not_found("Room")
    db.execute(update(LiveRoundSubmission).where(LiveRoundSubmission.room_id == room_id)
               .values(score=None, scored_at=None).execution_options(synchronize_session=False))
    db.execute(update(LiveRoomMember).where(LiveRoomMember.room_id == room_id)
               .values(total_points=0).execution_options(synchronize_session=False))
    db.execute(delete(PointsEntry).where(PointsEntry.source_key.like(_points_prefix(room) + "%"))
               .execution_options(synchronize_session=False))
    n = _member_count(db, room_id)
    db.commit()
    db.expire_all()
    return n


def remove_entries(db: Session, room_id: int) -> int:
    """Delete every entry in the room, every round and the quiz, so it can be played again from scratch.
    Players stay in the room; their totals and leaderboard points go back to 0."""
    room = db.get(LiveRoom, room_id)
    if not room:
        raise not_found("Room")
    subs = list(db.scalars(select(LiveRoundSubmission).where(LiveRoundSubmission.room_id == room_id)))
    for s in subs:
        db.delete(s)
    for member in db.scalars(select(LiveRoomMember).where(LiveRoomMember.room_id == room_id)).all():
        _refresh_points(db, room, member)
    db.commit()
    return len(subs)


def remove_round_entries(db: Session, room_id: int, round_key: str) -> int:
    """Delete every entry of one image round, with its scores, once that round is over.
    The round's ZIP is then empty, and players' totals drop those points."""
    if round_key not in ("image_creation_1", "image_creation_2"):
        raise bad_request("bad_round", "Only image round entries can be removed")
    room = db.get(LiveRoom, room_id)
    if not room:
        raise not_found("Room")
    if room.phase.value == round_key and room.subphase in (RoomSubphase.reveal, RoomSubphase.writing):
        raise conflict("round_running", "This round is still running. Remove its entries after it ends")
    keys = [round_key] + [old for old, new in _LEGACY_ROUND.items() if new == round_key]
    subs = list(db.scalars(select(LiveRoundSubmission).where(
        LiveRoundSubmission.room_id == room_id, LiveRoundSubmission.round_key.in_(keys)
    )))
    for s in subs:
        db.delete(s)
    for uid in {s.user_id for s in subs}:
        _refresh_points(db, room, _member(db, room_id, uid))
    db.commit()
    return len(subs)


def import_scores(db: Session, room_id: int, files: list[tuple[str, BinaryIO]], round_key: str | None = None) -> ScoreImportOut:
    """Bring graded scores back in. Good records are saved even when others have problems."""
    room = db.get(LiveRoom, room_id)
    if not room:
        raise not_found("Room")
    out = ScoreImportOut()
    subs: dict[tuple[str, str], LiveRoundSubmission] = {
        (str(s.user_id), _LEGACY_ROUND.get(s.round_key, s.round_key)): s
        for s in db.scalars(select(LiveRoundSubmission).where(LiveRoundSubmission.room_id == room_id))
        if s.round_key != QUIZ
    }
    # The grader's list names players by username only, and the round comes from the admin page.
    by_name = {
        (u.username or "").lower(): str(u.id)
        for u in db.scalars(select(User).where(User.id.in_({s.user_id for s in subs.values()})))
    } if subs else {}
    # Scores are added to what a player already has. A ZIP can hold the same entry twice (manifest.json
    # and its meta.json), so each player gets one score per import: the first one found.
    seen: dict[tuple[str, str], tuple[str, list[int]]] = {}
    for record in _score_records(files):
        rnd = str(record.get("round_key") or round_key or "")
        uid = record.get("user_id") or by_name.get(str(record.get("username") or "").lower(), "@" + str(record.get("username")))
        key = (str(uid).lower(), _LEGACY_ROUND.get(rnd, rnd))
        who = f"{record.get('display_name') or record.get('username') or key[0]} ({key[1]})"
        _, scores = seen.setdefault(key, (who, []))
        if record.get("score") is None:
            continue
        score = _whole_score(record["score"])
        sub = subs.get(key)
        problem = None
        if not rnd:
            problem = "has no round. Choose the round before importing"
        elif record.get("room_code") and str(record["room_code"]).upper() != room.code:
            problem = f"is from room {record['room_code']}, not {room.code}"
        elif not sub:
            problem = "has no entry in this room"
        elif score is None:
            problem = f"has a score that is not a number: {record['score']!r}"
        elif record.get("max_score") not in (None, sub.max_score):
            problem = f"was graded out of {record['max_score']}, but this round is out of {sub.max_score}"
        elif not 0 <= score <= sub.max_score:
            problem = f"has {score}, which is outside 0 to {sub.max_score}"
        if problem:
            message = f"{who} {problem}"
            if message not in out.problems:
                out.problems.append(message)
        elif score is not None and not scores:
            scores.append(score)

    if not seen:
        raise bad_request("no_scores", "No submission records found. Upload the graded ZIP, manifest.json or meta.json files")

    changed: set[str] = set()
    for key, (who, scores) in seen.items():
        if not scores:
            if not any(p.startswith(f"{who} ") for p in out.problems):
                out.ungraded += 1
            continue
        sub = subs[key]
        sub.score = (sub.score or 0) + scores[0]
        sub.scored_at = utcnow()
        changed.add(key[0])
        out.updated += 1
    for member in db.scalars(select(LiveRoomMember).where(LiveRoomMember.room_id == room_id)).all():
        if str(member.user_id) in changed:
            _refresh_points(db, room, member)
    db.commit()
    return out


def list_submissions(db: Session, room_id: int, round_key: str | None = None) -> list[LiveSubmissionAdmin]:
    room = db.get(LiveRoom, room_id)
    if not room:
        raise not_found("Room")
    # The quiz scores itself, so it has nothing to judge.
    q = select(LiveRoundSubmission).where(LiveRoundSubmission.room_id == room_id, LiveRoundSubmission.round_key != QUIZ)
    if round_key:
        aliases = [round_key]
        for legacy, modern in _LEGACY_ROUND.items():
            if modern == round_key:
                aliases.append(legacy)
        q = q.where(LiveRoundSubmission.round_key.in_(aliases))
    rows = list(db.scalars(q.order_by(LiveRoundSubmission.submitted_at.desc())).all())
    members = {
        m.user_id: m
        for m in db.scalars(select(LiveRoomMember).where(LiveRoomMember.room_id == room_id)).all()
    }
    users = {
        u.id: u for u in db.scalars(select(User).where(User.id.in_([r.user_id for r in rows]))).all()
    } if rows else {}
    out: list[LiveSubmissionAdmin] = []
    for r in rows:
        m = members.get(r.user_id)
        u = users.get(r.user_id)
        out.append(
            LiveSubmissionAdmin(
                id=r.id,
                user_id=r.user_id,
                display_name=m.display_name if m else (u.name if u else "Unknown"),
                username=u.username if u else None,
                round_key=_LEGACY_ROUND.get(r.round_key, r.round_key),
                content=r.content or "",
                image_url=r.image_url,
                link_url=r.link_url,
                score=r.score,
                max_score=r.max_score,
                submitted_at=r.submitted_at,
            )
        )
    return out


def delete_room(db: Session, room_id: int) -> None:
    room = db.get(LiveRoom, room_id)
    if not room:
        raise not_found("Room")
    keys = [_points_key(room, m.user_id) for m in room.members]
    db.execute(delete(PointsEntry).where(PointsEntry.source_key.in_(keys)))
    db.delete(room)
    db.commit()


def _slug(text: str, fallback: str = "round") -> str:
    s = re.sub(r"[^a-zA-Z0-9]+", "-", (text or "").strip()).strip("-").lower()
    return (s[:60] or fallback)


def _round_label(room: LiveRoom, round_key: str) -> str:
    key = _LEGACY_ROUND.get(round_key, round_key)
    cfg = normalize_config(room.config)
    block = cfg.get(key) or {}
    title = str(block.get("title") or "").strip()
    return title or _DEFAULT_TITLES.get(key, key)


def _safe_filename(name: str) -> str:
    return re.sub(r"[^\w.\-]+", "_", name, flags=re.UNICODE)[:80] or "entry"


def _read_artifact_bytes(image_url: str) -> tuple[bytes, str] | None:
    """Load a stored upload from local media or remote URL. Returns (bytes, extension)."""
    s = get_settings()
    if image_url.startswith(s.media_url.rstrip("/") + "/") or image_url.startswith("/media/"):
        rel = image_url.split("/media/", 1)[-1]
        path = Path(s.media_root) / rel
        if not path.is_file():
            return None
        data = path.read_bytes()
        ext = path.suffix.lstrip(".") or "bin"
        return data, ext
    if image_url.startswith("http://") or image_url.startswith("https://"):
        try:
            r = httpx.get(image_url, timeout=30, follow_redirects=True)
            r.raise_for_status()
        except httpx.HTTPError:
            return None
        ctype = (r.headers.get("content-type") or "").split(";")[0].strip().lower()
        ext = {"image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif"}.get(ctype, "bin")
        return r.content, ext
    return None


def build_submissions_zip(db: Session, room_id: int, round_key: str | None = None) -> tuple[bytes, str]:
    """
    Package player artifacts for offline judging.
    Layout: {room}/{event}/{round}/{NN_player}/submission + notes + meta
    Filename: {ROOM}_{event}_{round}_{timestamp}.zip  (or _all-events_)
    """
    room = db.get(LiveRoom, room_id)
    if not room:
        raise not_found("Room")

    rows = list_submissions(db, room_id, round_key)
    if not rows:
        raise bad_request("no_submissions", "No submissions to download for this selection")

    stamp = utcnow().strftime("%Y%m%d-%H%M")
    if round_key:
        modern = _LEGACY_ROUND.get(round_key, round_key)
        event_slug, round_slug = ROUND_ZIP_PATH.get(modern, (_slug(modern), "round_01"))
        zip_name = f"{room.code}_{event_slug}_{round_slug}_{stamp}.zip"
    else:
        event_slug, round_slug = "all-events", "all-rounds"
        zip_name = f"{room.code}_{event_slug}_{round_slug}_{stamp}.zip"

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        manifest: list[dict] = []
        for i, row in enumerate(rows, start=1):
            modern = _LEGACY_ROUND.get(row.round_key, row.round_key)
            ev, rnd = ROUND_ZIP_PATH.get(modern, (_slug(modern), "round_01"))
            who = _safe_filename(row.username or row.display_name or str(row.user_id)[:8])
            folder = f"{room.code}/{ev}/{rnd}/{i:02d}_{who}"

            entry: dict = {
                "index": i,
                "user_id": str(row.user_id),
                "username": row.username,
                "display_name": row.display_name,
                "room_code": room.code,
                "event_key": ev,
                "round_key": modern,
                "round_folder": rnd,
                "round_title": _round_label(room, modern),
                "submitted_at": row.submitted_at.isoformat(),
                "score": row.score,
                "max_score": row.max_score,
                "link_url": row.link_url,
                "has_image": bool(row.image_url),
                "has_content": bool(row.content and row.content.strip()),
            }

            if row.content and row.content.strip():
                zf.writestr(f"{folder}/notes.txt", row.content.strip() + "\n")
                if modern == "murder_mystery":
                    entry["answers"] = parse_case(row.content)

            if row.image_url:
                loaded = _read_artifact_bytes(row.image_url)
                if loaded:
                    data, ext = loaded
                    zf.writestr(f"{folder}/submission.{ext}", data)
                    entry["image_file"] = f"submission.{ext}"
                else:
                    zf.writestr(f"{folder}/image_url.txt", row.image_url + "\n")
                    entry["image_missing"] = True
                    entry["image_url"] = row.image_url

            if row.link_url:
                zf.writestr(f"{folder}/link.txt", row.link_url + "\n")

            zf.writestr(f"{folder}/meta.json", json.dumps(entry, indent=2) + "\n")
            manifest.append(entry)

        zf.writestr(
            "manifest.json",
            json.dumps(
                {
                    "room_code": room.code,
                    "room_title": room.title,
                    "filter_round_key": _LEGACY_ROUND.get(round_key, round_key) if round_key else None,
                    "exported_at": utcnow().isoformat(),
                    "layout": "{room}/{event}/{round}/{nn_player}/",
                    "count": len(manifest),
                    "submissions": manifest,
                },
                indent=2,
            )
            + "\n",
        )

    return buf.getvalue(), zip_name
