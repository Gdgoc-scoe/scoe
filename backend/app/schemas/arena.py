from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, model_validator

from app.models.arena import ActivityKind, SubmissionStatus
from app.schemas.common import ORM, SafeUrl, Slug


class ActivityCard(ORM):
    id: int
    slug: str
    title: str
    kind: ActivityKind
    summary: str
    event_id: int | None
    event_slug: str | None = None
    event_title: str | None = None
    starts_at: datetime | None
    ends_at: datetime | None
    state: str  # scheduled | live | ended | inactive
    time_limit_seconds: int | None
    question_count: int = 0
    results_published: bool


class MyAttempt(BaseModel):
    submission_id: int
    status: SubmissionStatus
    score: int | None
    max_score: int | None
    attempt_no: int
    submitted_at: datetime | None
    deadline_at: datetime | None
    feedback: str | None


class ActivityDetail(ActivityCard):
    instructions: str
    rules: list[str]
    external_url: str | None
    max_attempts: int
    max_points: int
    requires_registration: bool
    attempts: list[MyAttempt] = Field(default_factory=list)
    can_start: bool = False
    blocked_reason: str | None = None


class OptionPublic(BaseModel):
    id: int
    text: str


class QuestionPublic(BaseModel):
    id: int
    prompt: str
    points: int
    options: list[OptionPublic]


class QuizSession(BaseModel):
    submission_id: int
    activity_id: int
    deadline_at: datetime | None
    server_now: datetime
    questions: list[QuestionPublic]
    answers: dict[str, int]


class AnswersIn(BaseModel):
    answers: dict[str, int] = Field(default_factory=dict, max_length=500)


class TextSubmissionIn(BaseModel):
    content: str = Field(min_length=1, max_length=20000)
    link_url: SafeUrl = None


class QuestionReview(BaseModel):
    id: int
    prompt: str
    explanation: str
    points: int
    chosen_option_id: int | None
    correct_option_ids: list[int]
    options: list[OptionPublic]


class AttemptResult(BaseModel):
    submission_id: int
    status: SubmissionStatus
    score: int | None
    max_score: int | None
    points_awarded: int
    rank: int | None
    review: list[QuestionReview] | None  # only once answers may be revealed
    feedback: str | None = None


class RankingRow(BaseModel):
    rank: int
    user_id: str
    username: str
    name: str
    avatar_url: str | None
    score: int
    max_score: int | None
    duration_seconds: int | None


# ---- admin -----------------------------------------------------------------


class OptionIn(BaseModel):
    text: str = Field(min_length=1, max_length=500)
    is_correct: bool = False


class QuestionIn(BaseModel):
    prompt: str = Field(min_length=1, max_length=4000)
    explanation: str = Field(default="", max_length=4000)
    points: int = Field(default=1, ge=1, le=100)
    options: list[OptionIn] = Field(min_length=2, max_length=8)

    @model_validator(mode="after")
    def _one_correct(self) -> "QuestionIn":
        if sum(o.is_correct for o in self.options) != 1:
            raise ValueError("each question needs exactly one correct option")
        return self


class ActivityIn(BaseModel):
    slug: Slug = Field(max_length=120)
    title: str = Field(min_length=3, max_length=200)
    kind: ActivityKind
    event_id: int | None = None
    summary: str = Field(default="", max_length=400)
    instructions: str = Field(default="", max_length=20000)
    rules: list[str] = Field(default_factory=list, max_length=30)
    external_url: SafeUrl = None
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    is_active: bool = False
    time_limit_seconds: int | None = Field(default=None, ge=30, le=4 * 3600)
    max_attempts: int = Field(default=1, ge=1, le=20)
    max_points: int = Field(default=10, ge=0, le=1000)
    requires_registration: bool = False

    @model_validator(mode="after")
    def _check(self) -> "ActivityIn":
        if self.starts_at and self.ends_at and self.ends_at <= self.starts_at:
            raise ValueError("ends_at must be after starts_at")
        if self.kind == ActivityKind.external and self.external_url and not self.external_url.startswith("https://"):
            raise ValueError("external links must use https")
        return self


class QuestionAdmin(BaseModel):
    id: int
    prompt: str
    explanation: str
    points: int
    options: list[dict]


class ActivityAdmin(ActivityIn):
    id: int
    state: str
    results_published: bool
    questions: list[QuestionAdmin]
    submission_count: int
    pending_count: int


class SubmissionAdmin(BaseModel):
    id: int
    activity_id: int
    activity_title: str
    user_id: str
    username: str
    name: str
    status: SubmissionStatus
    attempt_no: int
    content: str | None
    link_url: str | None
    score: int | None
    max_score: int | None
    feedback: str | None
    submitted_at: datetime | None


class EvaluationIn(BaseModel):
    score: int = Field(ge=0, le=1000)
    feedback: str | None = Field(default=None, max_length=4000)


class PublishResultsOut(BaseModel):
    awarded: int
    already_awarded: int


Visibility = Literal["all", "live"]
