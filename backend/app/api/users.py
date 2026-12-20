from fastapi import APIRouter, Depends, Response, UploadFile
from sqlalchemy import select

from app.core.deps import DB, CurrentUser
from app.core.errors import bad_request, conflict, not_found
from app.core.ratelimit import account_rate_limit, auth_rate_limit
from app.core.security import hash_password, verify_password
from app.models.user import User
from app.schemas.leaderboard import ProfileStats
from app.schemas.user import PasswordChange, ProfileUpdate, UserMe, UserPublic
from app.services import auth_service, scoring_service, storage

router = APIRouter(tags=["profile"])


@router.patch("/me", response_model=UserMe)
def update_me(data: ProfileUpdate, user: CurrentUser, db: DB) -> UserMe:
    changes = data.model_dump(exclude_unset=True)
    if "username" in changes and changes["username"] != user.username:
        if db.scalar(select(User.id).where(User.username == changes["username"])):
            raise conflict("username_taken", "That username is taken")
    for k, v in changes.items():
        if k in ("name", "username", "theme_preference") and v is None:
            continue
        setattr(user, k, v)
    db.commit()
    db.refresh(user)
    return auth_service.to_me(user)


@router.post("/me/password", response_model=UserMe, dependencies=[Depends(auth_rate_limit)])
def change_password(data: PasswordChange, response: Response, user: CurrentUser, db: DB) -> UserMe:
    account_rate_limit("password", str(user.id))
    if user.password_hash and not verify_password(data.current_password or "", user.password_hash):
        raise bad_request("wrong_password", "Your current password is incorrect")
    if len(data.new_password.encode()) > 72:
        raise bad_request("password_too_long", "Password is too long")
    user.password_hash = hash_password(data.new_password)
    user.session_version += 1  # signs out other devices
    db.commit()
    auth_service.set_session_cookie(response, user)
    return auth_service.to_me(user)


@router.post("/me/logout-all", response_model=UserMe)
def logout_everywhere(response: Response, user: CurrentUser, db: DB) -> UserMe:
    user.session_version += 1
    db.commit()
    auth_service.set_session_cookie(response, user)
    return auth_service.to_me(user)


@router.post("/me/avatar", response_model=UserMe)
async def upload_avatar(file: UploadFile, user: CurrentUser, db: DB) -> UserMe:
    data = await file.read()
    user.avatar_url = storage.save_image(data, "avatars")
    db.commit()
    return auth_service.to_me(user)


@router.get("/me/stats", response_model=ProfileStats)
def my_stats(user: CurrentUser, db: DB) -> ProfileStats:
    return scoring_service.profile_stats(db, user)


@router.get("/users/{username}", response_model=UserPublic)
def public_profile(username: str, db: DB) -> UserPublic:
    u = db.scalar(select(User).where(User.username == username.lower(), User.is_active.is_(True)))
    if not u:
        raise not_found("User")
    return UserPublic.model_validate(u)


@router.get("/users/{username}/stats", response_model=ProfileStats)
def public_stats(username: str, db: DB) -> ProfileStats:
    u = db.scalar(select(User).where(User.username == username.lower(), User.is_active.is_(True)))
    if not u:
        raise not_found("User")
    stats = scoring_service.profile_stats(db, u)
    # Public view: no detailed points history
    stats.history = []
    return stats
