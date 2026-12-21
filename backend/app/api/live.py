"""Public Live Arena room API — join by code, poll state, submit, temporary leaderboard."""

from typing import Annotated, Literal

from fastapi import APIRouter, Path, Query, UploadFile

from app.core.deps import DB, CurrentUser, OptionalUser
from app.schemas.live_room import JoinIn, LeaderboardRow, LiveRoomState, LiveSubmitIn, RoundKey
from app.services import live_room_service as svc
from app.services import storage

router = APIRouter(prefix="/live", tags=["live-arena"])


@router.post("/join", response_model=LiveRoomState)
def join(data: JoinIn, db: DB, user: CurrentUser) -> LiveRoomState:
    room = svc.join_room(db, data, user)
    return svc.to_state(db, room, user)


@router.get("/rooms/{code}", response_model=LiveRoomState)
def room_state(code: Annotated[str, Path(min_length=4, max_length=12)], db: DB, user: CurrentUser) -> LiveRoomState:
    room = svc.get_by_code(db, code)
    svc._require_member(db, room, user)
    return svc.to_state(db, room, user)


@router.get("/rooms/{code}/leaderboard", response_model=list[LeaderboardRow])
def room_leaderboard(
    code: Annotated[str, Path(min_length=4, max_length=12)], db: DB, user: OptionalUser
) -> list[LeaderboardRow]:
    return svc.leaderboard(db, code, user)


@router.post("/rooms/{code}/upload", response_model=dict)
async def upload_artifact(
    code: Annotated[str, Path(min_length=4, max_length=12)],
    file: UploadFile,
    db: DB,
    user: CurrentUser,
    kind: Annotated[Literal["image", "code"], Query()] = "image",
) -> dict:
    """Players upload a result image (image rounds) or corrected code file (code fix)."""
    room = svc.get_by_code(db, code)
    svc._require_member(db, room, user)
    data = await file.read()
    if kind == "code":
        url = storage.save_code_file(data, "live", file.filename)
    else:
        url = storage.save_image(data, "live")
    return {"url": url}


@router.post("/rooms/{code}/rounds/{round_key}/submit", response_model=LiveRoomState)
def submit(
    code: Annotated[str, Path(min_length=4, max_length=12)],
    round_key: RoundKey,
    data: LiveSubmitIn,
    db: DB,
    user: CurrentUser,
) -> LiveRoomState:
    return svc.submit(db, code, round_key, data, user)
