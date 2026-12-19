import re
import uuid
from datetime import datetime
from typing import Literal

from pydantic import AfterValidator, BaseModel, EmailStr, Field, field_validator
from typing_extensions import Annotated

from app.models.user import Role
from app.schemas.common import ORM, SafeUrl


def _username(v: str) -> str:
    v = v.strip().lower()
    if not re.fullmatch(r"[a-z0-9_]{3,30}", v):
        raise ValueError("3–30 characters: lowercase letters, numbers and underscores")
    return v


Username = Annotated[str, AfterValidator(_username)]


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    username: Username
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

    @field_validator("password")
    @classmethod
    def _pw(cls, v: str) -> str:
        if len(v.encode("utf-8")) > 72:
            raise ValueError("password is too long (max 72 bytes)")
        if v.isdigit() or v.isalpha():
            raise ValueError("use a mix of letters and numbers or symbols")
        return v


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserPublic(ORM):
    id: uuid.UUID
    username: str
    name: str
    avatar_url: str | None
    github_url: str | None


class UserMe(UserPublic):
    email: str
    role: Role
    theme_preference: str
    has_password: bool
    providers: list[str]
    created_at: datetime


class ProfileUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    username: Username | None = None
    github_url: SafeUrl = None
    avatar_url: SafeUrl = None
    theme_preference: Literal["system", "light", "dark"] | None = None


class PasswordChange(BaseModel):
    current_password: str | None = None
    new_password: str = Field(min_length=8, max_length=128)


class AuthProviders(BaseModel):
    google: bool
    github: bool
    email: bool = True


class AdminUserRow(ORM):
    id: uuid.UUID
    username: str
    name: str
    email: str
    role: Role
    is_active: bool
    avatar_url: str | None
    created_at: datetime


class RoleUpdate(BaseModel):
    role: Role | None = None
    is_active: bool | None = None
