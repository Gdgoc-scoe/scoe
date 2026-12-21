"""Live Arena room sync — join by code, phase machine, submissions, temporary leaderboard."""

from __future__ import annotations

import io
import json
import re
import secrets
import string
import zipfile
from datetime import timedelta
from pathlib import Path
from uuid import UUID

import httpx
from pydantic import ValidationError
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import utcnow
from app.core.errors import AppError, bad_request, conflict, forbidden, not_found
from app.models.content import SiteSetting
from app.models.live_room import LiveRoom, LiveRoomMember, LiveRoundSubmission, RoomPhase, RoomSubphase
from app.models.user import User
from app.schemas.live_room import (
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
    RoomConfig,
    RoundKey,
    ScoreIn,
)

# phase → round_key for playable challenges
PHASE_TO_ROUND: dict[RoomPhase, RoundKey] = {
    RoomPhase.image_creation_1: "image_creation_1",
    RoomPhase.image_creation_2: "image_creation_2",
    RoomPhase.murder_mystery: "murder_mystery",
    RoomPhase.code_fix: "code_fix",
}

# ZIP folder layout: event / round
ROUND_ZIP_PATH: dict[str, tuple[str, str]] = {
    "image_creation_1": ("image_creation", "round_01"),
    "image_creation_2": ("image_creation", "round_02"),
    "murder_mystery": ("murder_mystery", "round_01"),
    "code_fix": ("code_fix", "round_01"),
}

_LEGACY_ROUND = {
    "image_recreation": "image_creation_1",
    "prompt_rescue": "murder_mystery",
}

_DEFAULT_TITLES = {
    "image_creation_1": "Image-Creation-Round-1",
    "image_creation_2": "Image-Creation-Round-2",
    "murder_mystery": "Murder-Mystery",
    "code_fix": "Code-Fix",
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
    """Strip scoring keywords from participant-facing payload."""
    out: dict = {}
    for key, block in cfg.items():
        if isinstance(block, dict):
            cleaned = dict(block)
            cleaned.pop("scoring_keywords", None)
            out[key] = cleaned
        else:
            out[key] = block
    return out


def _member_count(db: Session, room_id: int) -> int:
    return int(db.scalar(select(func.count()).select_from(LiveRoomMember).where(LiveRoomMember.room_id == room_id)) or 0)


def _my_rounds(db: Session, room_id: int, user_id: UUID) -> list[MyRoundStatus]:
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
    return out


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
    return LiveRoomState(
        id=room.id,
        code=room.code,
        title=room.title,
        is_open=room.is_open,
        phase=room.phase,
        subphase=room.subphase,
        phase_started_at=room.phase_started_at,
        phase_deadline_at=room.phase_deadline_at,
        server_now=utcnow(),
        member_count=_member_count(db, room.id),
        config=_public_config(cfg),
        my_rounds=_my_rounds(db, room.id, user.id) if user else [],
        my_points=_my_points(db, room.id, user.id) if user else 0,
        theme=get_theme(db),
    )


def to_admin(db: Session, room: LiveRoom) -> LiveRoomAdmin:
    base = to_state(db, room, None)
    payload = base.model_dump()
    payload.update(created_at=room.created_at, full_config=normalize_config(room.config))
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
        room.config = data.config.model_dump(mode="json")
    db.commit()
    db.refresh(room)
    return room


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
    members = db.scalars(
        select(LiveRoomMember).where(LiveRoomMember.room_id == room.id).order_by(
            LiveRoomMember.total_points.desc(), LiveRoomMember.joined_at.asc()
        )
    ).all()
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


def _require_member(db: Session, room: LiveRoom, user: User) -> LiveRoomMember:
    m = db.scalar(
        select(LiveRoomMember).where(LiveRoomMember.room_id == room.id, LiveRoomMember.user_id == user.id)
    )
    if not m:
        raise forbidden("Join the room first")
    return m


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
    if round_key == "code_fix" and not (data.image_url or notes):
        raise bad_request("need_code", "Upload your corrected code file (or paste the code)")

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
    if notes and (block.get("scoring_keywords") or []):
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
        member = _require_member(db, room, user)
        member.total_points = int(member.total_points) + int(score)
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

    member = db.scalar(
        select(LiveRoomMember).where(LiveRoomMember.room_id == room_id, LiveRoomMember.user_id == data.user_id)
    )
    if not member:
        raise not_found("Member")

    prev = sub.score or 0
    member.total_points = int(member.total_points) - prev + data.score
    sub.score = data.score
    sub.scored_at = utcnow()
    db.commit()
    db.refresh(room)
    return room


def list_submissions(db: Session, room_id: int, round_key: str | None = None) -> list[LiveSubmissionAdmin]:
    room = db.get(LiveRoom, room_id)
    if not room:
        raise not_found("Room")
    q = select(LiveRoundSubmission).where(LiveRoundSubmission.room_id == room_id)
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
