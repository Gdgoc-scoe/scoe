import uuid
from collections.abc import Callable
from typing import Annotated

from fastapi import Depends, Request, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.errors import AppError, forbidden
from app.core.security import decode_session_token
from app.models.user import Role, User

DB = Annotated[Session, Depends(get_db)]


def _user_from_request(request: Request, db: Session) -> User | None:
    token = request.cookies.get(get_settings().cookie_name)
    if not token:
        auth = request.headers.get("authorization", "")
        if auth.lower().startswith("bearer "):
            token = auth[7:]
    if not token:
        return None
    data = decode_session_token(token)
    if not data:
        return None
    try:
        user = db.get(User, uuid.UUID(data["sub"]))
    except (ValueError, KeyError):
        return None
    if not user or not user.is_active or user.session_version != data.get("sv"):
        return None
    return user


def optional_user(request: Request, db: DB) -> User | None:
    return _user_from_request(request, db)


def current_user(request: Request, db: DB) -> User:
    user = _user_from_request(request, db)
    if not user:
        raise AppError(status.HTTP_401_UNAUTHORIZED, "unauthenticated", "Please sign in to continue")
    return user


def require_role(minimum: Role) -> Callable[..., User]:
    def _dep(user: Annotated[User, Depends(current_user)]) -> User:
        if not user.has_role(minimum):
            raise forbidden()
        return user

    return _dep


OptionalUser = Annotated[User | None, Depends(optional_user)]
CurrentUser = Annotated[User, Depends(current_user)]
Organizer = Annotated[User, Depends(require_role(Role.organizer))]
Admin = Annotated[User, Depends(require_role(Role.admin))]
