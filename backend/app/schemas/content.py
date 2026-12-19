from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import ORM, SafeUrl
from app.schemas.event import EventCard

Platform = Literal["whatsapp", "discord", "instagram", "linkedin", "github", "x", "youtube", "email"]


class StatIn(BaseModel):
    value: str = Field(min_length=1, max_length=20)
    label: str = Field(min_length=1, max_length=80)
    sort: int = 0
    is_active: bool = True


class StatOut(StatIn, ORM):
    id: int


class SocialLinkIn(BaseModel):
    platform: Platform
    handle: str = Field(min_length=1, max_length=80)
    url: SafeUrl
    description: str = Field(default="", max_length=200)
    sort: int = 0


class SocialLinkOut(SocialLinkIn, ORM):
    id: int


class ResourceIn(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    kind: Literal["learning", "documentation", "project", "publication"] = "learning"
    provider: str = Field(default="", max_length=80)
    description: str = Field(default="", max_length=2000)
    url: SafeUrl
    level: str = Field(default="", max_length=40)
    tags: str = Field(default="", max_length=300)
    sort: int = 0
    is_published: bool = True


class ResourceOut(ResourceIn, ORM):
    id: int


class AnnouncementIn(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    body: str = Field(default="", max_length=4000)
    link_url: SafeUrl = None
    link_label: str | None = Field(default=None, max_length=60)
    is_active: bool = True


class AnnouncementOut(AnnouncementIn, ORM):
    id: int
    created_at: datetime


class AchievementIn(BaseModel):
    code: str = Field(pattern=r"^[a-z0-9-]{2,50}$")
    name: str = Field(min_length=2, max_length=100)
    description: str = Field(default="", max_length=300)
    icon: str = Field(default="award", max_length=40)
    color: str = Field(default="#4285f4", pattern=r"^#[0-9a-fA-F]{6}$")


class AchievementOut(AchievementIn, ORM):
    id: int
    is_automatic: bool


class Settings(BaseModel):
    contact_email: str = ""
    campus: str = ""


class HomeData(BaseModel):
    upcoming: EventCard | None
    recent: list[EventCard]
    stats: list[StatOut]
    announcements: list[AnnouncementOut]
    resources: list[ResourceOut]
    social: list[SocialLinkOut]
    settings: Settings


class SiteData(BaseModel):
    social: list[SocialLinkOut]
    settings: Settings
