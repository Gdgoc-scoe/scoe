from typing import Annotated, Literal

from fastapi import APIRouter, Query

from app.core.deps import DB, CurrentUser, OptionalUser
from app.schemas.arena import ActivityCard, ActivityDetail, AnswersIn, AttemptResult, QuizSession, RankingRow, TextSubmissionIn
from app.schemas.content import HomeData, ResourceOut, SiteData
from app.schemas.event import EventCard, EventDetail
from app.schemas.leaderboard import Board, LeaderboardPage
from app.services import arena_service, content_service, event_service, scoring_service

router = APIRouter()

# ---- site -----------------------------------------------------------------------


@router.get("/home", response_model=HomeData, tags=["site"])
def home(db: DB) -> HomeData:
    return content_service.home(db)


@router.get("/site", response_model=SiteData, tags=["site"])
def site(db: DB) -> SiteData:
    return content_service.site(db)


@router.get("/resources", response_model=list[ResourceOut], tags=["site"])
def resources(db: DB, kind: str | None = None) -> list[ResourceOut]:
    return content_service.resources(db, kind)


# ---- events -----------------------------------------------------------------------


@router.get("/events", response_model=list[EventCard], tags=["events"])
def events(
    db: DB,
    status: Literal["upcoming", "ongoing", "past"] | None = None,
    category: Annotated[str | None, Query(max_length=40)] = None,
    q: Annotated[str | None, Query(max_length=80)] = None,
) -> list[EventCard]:
    return event_service.list_public(db, status, category, q)


@router.get("/events/{slug}", response_model=EventDetail, tags=["events"])
def event(slug: str, db: DB, user: OptionalUser) -> EventDetail:
    return event_service.detail(db, slug, user)


@router.post("/events/{slug}/registration", response_model=EventDetail, tags=["events"])
def register(slug: str, db: DB, user: CurrentUser) -> EventDetail:
    return event_service.register_user(db, slug, user)


@router.delete("/events/{slug}/registration", response_model=EventDetail, tags=["events"])
def unregister(slug: str, db: DB, user: CurrentUser) -> EventDetail:
    return event_service.unregister_user(db, slug, user)


# ---- arena ------------------------------------------------------------------------


@router.get("/arena/activities", response_model=list[ActivityCard], tags=["arena"])
def activities(db: DB, event: Annotated[str | None, Query(max_length=120)] = None) -> list[ActivityCard]:
    return arena_service.list_public(db, event)


@router.get("/arena/activities/{slug}", response_model=ActivityDetail, tags=["arena"])
def activity(slug: str, db: DB, user: OptionalUser) -> ActivityDetail:
    return arena_service.detail(db, slug, user)


@router.get("/arena/activities/{slug}/rankings", response_model=list[RankingRow], tags=["arena"])
def activity_rankings(slug: str, db: DB) -> list[RankingRow]:
    return arena_service.rankings(db, slug)[:100]


@router.post("/arena/activities/{slug}/start", response_model=QuizSession, tags=["arena"])
def start(slug: str, db: DB, user: CurrentUser) -> QuizSession:
    return arena_service.start_quiz(db, slug, user)


@router.post("/arena/activities/{slug}/submissions", response_model=AttemptResult, status_code=201, tags=["arena"])
def submit_text(slug: str, data: TextSubmissionIn, db: DB, user: CurrentUser) -> AttemptResult:
    return arena_service.submit_text(db, slug, user, data.content, data.link_url)


@router.put("/arena/attempts/{submission_id}/answers", response_model=QuizSession, tags=["arena"])
def save(submission_id: int, data: AnswersIn, db: DB, user: CurrentUser) -> QuizSession:
    return arena_service.save_answers(db, submission_id, user, data.answers)


@router.post("/arena/attempts/{submission_id}/submit", response_model=AttemptResult, tags=["arena"])
def submit(submission_id: int, data: AnswersIn, db: DB, user: CurrentUser) -> AttemptResult:
    return arena_service.submit_quiz(db, submission_id, user, data.answers)


@router.get("/arena/attempts/{submission_id}/result", response_model=AttemptResult, tags=["arena"])
def attempt_result(submission_id: int, db: DB, user: CurrentUser) -> AttemptResult:
    return arena_service.result(db, submission_id, user)


# ---- leaderboard ----------------------------------------------------------------------


@router.get("/leaderboard", response_model=LeaderboardPage, tags=["leaderboard"])
def leaderboard(
    db: DB,
    user: OptionalUser,
    board: Board = "overall",
    event: Annotated[str | None, Query(max_length=120)] = None,
    page: Annotated[int, Query(ge=1, le=1000)] = 1,
    page_size: Annotated[int, Query(ge=5, le=100)] = 25,
) -> LeaderboardPage:
    return scoring_service.leaderboard(db, board, event, page, page_size, user)
