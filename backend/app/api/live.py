"""Public Live Arena room API — join by code, poll state, submit, temporary leaderboard."""

from typing import Annotated

from fastapi import APIRouter, Path, UploadFile

from app.core.deps import DB, CurrentUser, OptionalUser
from app.schemas.live_room import JoinIn, LeaderboardRow, LiveRoomState, LiveSubmitIn, QuizAnswerIn, RoundKey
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
) -> dict:
    """Players upload their result image."""
    room = svc.get_by_code(db, code)
    svc._require_member(db, room, user)
    data = await file.read()
    return {"url": storage.save_image(data, "live")}


@router.post("/rooms/{code}/quiz/answer", response_model=LiveRoomState)
def answer_quiz(
    code: Annotated[str, Path(min_length=4, max_length=12)], data: QuizAnswerIn, db: DB, user: CurrentUser
) -> LiveRoomState:
    return svc.answer_quiz(db, code, data, user)


@router.post("/rooms/{code}/rounds/{round_key}/submit", response_model=LiveRoomState)
def submit(
    code: Annotated[str, Path(min_length=4, max_length=12)],
    round_key: RoundKey,
    data: LiveSubmitIn,
    db: DB,
    user: CurrentUser,
) -> LiveRoomState:
    return svc.submit(db, code, round_key, data, user)
