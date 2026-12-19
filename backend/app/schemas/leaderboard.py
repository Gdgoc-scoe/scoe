from datetime import datetime
from typing import Literal

from pydantic import BaseModel

from app.schemas.content import AchievementOut

Board = Literal["overall", "event", "quiz", "competition"]


class BadgeLite(BaseModel):
    code: str
    name: str
    icon: str
    color: str


class LeaderboardRow(BaseModel):
    rank: int
    user_id: str
    username: str
    name: str
    avatar_url: str | None
    points: int
    achievements: list[BadgeLite]


class LeaderboardPage(BaseModel):
    board: Board
    event_slug: str | None
    items: list[LeaderboardRow]
    total: int
    page: int
    page_size: int
    me: LeaderboardRow | None


class PointsHistoryRow(BaseModel):
    points: int
    reason: str
    event_title: str | None
    activity_title: str | None
    created_at: datetime


class ParticipationRow(BaseModel):
    event_slug: str
    event_title: str
    starts_at: datetime
    status: str


class AttemptRow(BaseModel):
    activity_id: int
    activity_slug: str
    activity_title: str
    kind: str
    event_title: str | None
    status: str
    score: int | None
    max_score: int | None
    submitted_at: datetime | None


class ProfileStats(BaseModel):
    total_points: int
    rank: int | None
    events: list[ParticipationRow]
    attempts: list[AttemptRow]
    achievements: list[AchievementOut]
    history: list[PointsHistoryRow]
