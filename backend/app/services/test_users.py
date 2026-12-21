"""Dev/test cohort: five Indian-named players for local Arena dry-runs."""

from __future__ import annotations

from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import bad_request, forbidden, not_found
from app.core.security import hash_password
from app.models.live_room import LiveRoom, LiveRoomMember, RoomPhase
from app.models.user import Role, User
from app.schemas.live_room import JoinIn
from app.services import live_room_service


TEST_PASSWORD = "TestArena1!"


@dataclass(frozen=True)
class TestPersona:
    slot: int
    name: str
    username: str
    email: str


TEST_PERSONAS: tuple[TestPersona, ...] = (
    TestPersona(1, "Aarav Sharma", "aarav_sharma", "aarav.sharma@test.gdg.scoe"),
    TestPersona(2, "Priya Patel", "priya_patel", "priya.patel@test.gdg.scoe"),
    TestPersona(3, "Rohan Iyer", "rohan_iyer", "rohan.iyer@test.gdg.scoe"),
    TestPersona(4, "Ananya Reddy", "ananya_reddy", "ananya.reddy@test.gdg.scoe"),
    TestPersona(5, "Kabir Singh", "kabir_singh", "kabir.singh@test.gdg.scoe"),
)


def require_non_production() -> None:
    if get_settings().environment == "production":
        raise forbidden("Test users are disabled in production")


def persona_for_slot(slot: int) -> TestPersona:
    for p in TEST_PERSONAS:
        if p.slot == slot:
            return p
    raise bad_request("bad_slot", "Use a test slot from 1 to 5")


def ensure_test_users(db: Session) -> list[User]:
    """Create the five test accounts if missing; reset password so /1…/5 keep working."""
    require_non_production()
    users: list[User] = []
    for p in TEST_PERSONAS:
        user = db.scalar(select(User).where(User.email == p.email))
        if not user:
            user = User(
                email=p.email,
                username=p.username,
                name=p.name,
                password_hash=hash_password(TEST_PASSWORD),
                role=Role.participant,
                is_active=True,
            )
            db.add(user)
        else:
            user.name = p.name
            user.username = p.username
            user.password_hash = hash_password(TEST_PASSWORD)
            user.is_active = True
            user.role = Role.participant
        users.append(user)
    db.commit()
    for u in users:
        db.refresh(u)
    return users


def get_test_user(db: Session, slot: int) -> User:
    require_non_production()
    p = persona_for_slot(slot)
    user = db.scalar(select(User).where(User.email == p.email))
    if not user:
        ensure_test_users(db)
        user = db.scalar(select(User).where(User.email == p.email))
    if not user or not user.is_active:
        raise not_found("Test user")
    return user


def active_room(db: Session, room_id: int | None = None) -> LiveRoom:
    if room_id is not None:
        room = db.get(LiveRoom, room_id)
        if not room:
            raise not_found("Room")
        return room
    room = db.scalar(
        select(LiveRoom)
        .where(LiveRoom.is_open.is_(True), LiveRoom.phase != RoomPhase.finished)
        .order_by(LiveRoom.created_at.desc())
    )
    if not room:
        raise bad_request("no_active_room", "Create or open a live room first")
    return room


def activate_and_join(db: Session, room_id: int | None = None) -> dict:
    """Ensure test users exist and join them into the selected/active room."""
    require_non_production()
    room = active_room(db, room_id)
    if room.phase == RoomPhase.finished:
        raise bad_request("room_closed", "That room is finished — pick an open room")
    # Temporarily allow joins even if locked, for test activation.
    was_open = room.is_open
    room.is_open = True
    db.commit()

    users = ensure_test_users(db)
    joined: list[dict] = []
    for u in users:
        live_room_service.join_room(db, JoinIn(code=room.code), u)
        joined.append({"slot": next(p.slot for p in TEST_PERSONAS if p.email == u.email), "name": u.name, "username": u.username})

    room.is_open = was_open
    db.commit()
    db.refresh(room)

    return {
        "room_id": room.id,
        "room_code": room.code,
        "room_title": room.title,
        "joined": joined,
        "hint": "Open http://localhost:5173/1 … /5 to sign in as each test player",
    }


def preferred_room_code(db: Session, user: User) -> str | None:
    """Newest non-finished room this user has joined (for /1…/5 redirect)."""
    code = db.scalar(
        select(LiveRoom.code)
        .join(LiveRoomMember, LiveRoomMember.room_id == LiveRoom.id)
        .where(LiveRoomMember.user_id == user.id, LiveRoom.phase != RoomPhase.finished)
        .order_by(LiveRoom.created_at.desc())
        .limit(1)
    )
    return code


def list_test_users(db: Session) -> list[dict]:
    require_non_production()
    out: list[dict] = []
    for p in TEST_PERSONAS:
        user = db.scalar(select(User).where(User.email == p.email))
        member_rooms: list[str] = []
        if user:
            codes = db.scalars(
                select(LiveRoom.code)
                .join(LiveRoomMember, LiveRoomMember.room_id == LiveRoom.id)
                .where(LiveRoomMember.user_id == user.id)
            ).all()
            member_rooms = list(codes)
        out.append(
            {
                "slot": p.slot,
                "name": p.name,
                "username": p.username,
                "email": p.email,
                "exists": user is not None,
                "room_codes": member_rooms,
                "quick_url": f"/{p.slot}",
            }
        )
    return out
