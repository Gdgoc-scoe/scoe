import re
from typing import Annotated, Generic, TypeVar

from pydantic import AfterValidator, BaseModel, ConfigDict

T = TypeVar("T")

_SAFE_URL = re.compile(r"^https?://[^\s<>\"']+$", re.IGNORECASE)


def _check_url(v: str | None) -> str | None:
    """Only absolute http(s) URLs or site-relative /media paths — never javascript: etc."""
    if v is None or v == "":
        return None
    v = v.strip()
    if v.startswith("/media/") or _SAFE_URL.match(v):
        return v
    raise ValueError("must be an http(s) URL")


SafeUrl = Annotated[str | None, AfterValidator(_check_url)]


def _check_slug(v: str) -> str:
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", v):
        raise ValueError("use lowercase letters, numbers and hyphens")
    return v


Slug = Annotated[str, AfterValidator(_check_slug)]


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class Page(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int


class Message(BaseModel):
    message: str
