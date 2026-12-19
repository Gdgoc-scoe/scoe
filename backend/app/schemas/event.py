from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, model_validator

from app.schemas.common import ORM, SafeUrl, Slug


class Speaker(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    title: str = Field(default="", max_length=160)
    url: SafeUrl = None


class LinkItem(BaseModel):
    label: str = Field(min_length=1, max_length=120)
    url: SafeUrl


class EventImageOut(ORM):
    id: int
    url: str
    caption: str


class EventCard(ORM):
    id: int
    slug: str
    title: str
    summary: str
    category: str
    format: str
    venue: str | None
    starts_at: datetime
    ends_at: datetime
    is_tentative: bool
    banner_url: str | None
    status: str
    registration_mode: str
    registration_open: bool
    registration_url: str | None
    registration_status: str  # open | closed | full | external | none


class EventDetail(EventCard):
    description: str
    online_url: str | None
    capacity: int | None
    registered_count: int
    is_registered: bool
    recording_url: str | None
    speakers: list[Speaker]
    resources: list[LinkItem]
    images: list[EventImageOut]
    activities: list["ActivityCard"]


class EventIn(BaseModel):
    slug: Slug = Field(max_length=120)
    title: str = Field(min_length=3, max_length=200)
    summary: str = Field(default="", max_length=400)
    description: str = Field(default="", max_length=20000)
    category: str = Field(default="workshop", max_length=40)
    format: Literal["online", "offline", "hybrid"] = "offline"
    venue: str | None = Field(default=None, max_length=200)
    online_url: SafeUrl = None
    starts_at: datetime
    ends_at: datetime
    is_tentative: bool = False
    registration_mode: Literal["none", "internal", "external"] = "internal"
    registration_url: SafeUrl = None
    registration_open: bool = True
    capacity: int | None = Field(default=None, ge=1, le=100000)
    banner_url: SafeUrl = None
    recording_url: SafeUrl = None
    speakers: list[Speaker] = Field(default_factory=list, max_length=30)
    resources: list[LinkItem] = Field(default_factory=list, max_length=30)
    is_published: bool = False
    is_archived: bool = False

    @model_validator(mode="after")
    def _check(self) -> "EventIn":
        if self.ends_at <= self.starts_at:
            raise ValueError("ends_at must be after starts_at")
        if self.registration_mode == "external" and not self.registration_url:
            raise ValueError("registration_url is required for external registration")
        return self


class EventAdmin(EventIn, ORM):
    id: int
    status: str
    registered_count: int
    images: list[EventImageOut]
    created_at: datetime


class ImageIn(BaseModel):
    url: SafeUrl
    caption: str = Field(default="", max_length=200)


class Registrant(BaseModel):
    user_id: str
    username: str
    name: str
    email: str
    registered_at: datetime


from app.schemas.arena import ActivityCard  # noqa: E402

EventDetail.model_rebuild()
