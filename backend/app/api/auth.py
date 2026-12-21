from typing import Annotated
from urllib.parse import urlencode

from fastapi import APIRouter, Depends, Query, Request, Response
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import RedirectResponse

from app.core.config import get_settings
from app.core.deps import DB, CurrentUser, OptionalUser
from app.core.errors import AppError
from app.core.ratelimit import account_rate_limit, auth_rate_limit
from app.core.security import check_password, make_password_hash, random_token, read_state, sign_state
from app.schemas.common import Message
from app.schemas.user import AuthProviders, LoginIn, RegisterIn, UserMe
from app.services import auth_service, oauth, test_users

router = APIRouter(prefix="/auth", tags=["auth"])

STATE_COOKIE = "gdg_oauth_state"


@router.get("/providers", response_model=AuthProviders)
def providers() -> AuthProviders:
    s = get_settings()
    return AuthProviders(google=s.google_enabled, github=s.github_enabled)


@router.post("/test-login/{slot}", response_model=dict)
def test_login(slot: int, response: Response, db: DB) -> dict:
    """Dev-only: sign in as one of the five Arena test players (slots 1–5). Disabled in production."""
    user = test_users.get_test_user(db, slot)
    auth_service.set_session_cookie(response, user)
    room_code = test_users.preferred_room_code(db, user)
    return {"user": auth_service.to_me(user), "room_code": room_code}


@router.post("/register", response_model=UserMe, status_code=201, dependencies=[Depends(auth_rate_limit)])
async def register(data: RegisterIn, response: Response, db: DB) -> UserMe:
    account_rate_limit("register", data.email)
    hashed = await make_password_hash(data.password)  # slow, and off the DB connection
    user = await run_in_threadpool(auth_service.register, db, data, hashed)
    auth_service.set_session_cookie(response, user)
    return await run_in_threadpool(auth_service.to_me, user)


@router.post("/login", response_model=UserMe, dependencies=[Depends(auth_rate_limit)])
async def login(data: LoginIn, response: Response, db: DB) -> UserMe:
    account_rate_limit("login", data.email)
    user = await run_in_threadpool(auth_service.find_for_login, db, data.email)
    ok = await check_password(data.password, user.password_hash if user else None)
    user = auth_service.finish_login(user, ok)
    auth_service.set_session_cookie(response, user)
    return await run_in_threadpool(auth_service.to_me, user)


@router.post("/logout", response_model=Message)
def logout(response: Response) -> Message:
    auth_service.clear_session_cookie(response)
    return Message(message="Signed out")


@router.get("/session", response_model=UserMe | None)
def session(user: OptionalUser) -> UserMe | None:
    """Like /me, but returns null instead of 401 for visitors (keeps the browser console clean)."""
    return auth_service.to_me(user) if user else None


@router.get("/me", response_model=UserMe)
def me(user: CurrentUser) -> UserMe:
    return auth_service.to_me(user)


def _safe_next(next_path: str | None) -> str:
    # Only same-site relative paths — prevents open redirects.
    if next_path and next_path.startswith("/") and not next_path.startswith("//"):
        return next_path
    return "/profile"


@router.get("/oauth/{provider}/start", dependencies=[Depends(auth_rate_limit)])
def oauth_start(provider: str, next: Annotated[str | None, Query(max_length=200)] = None) -> RedirectResponse:
    nonce = random_token()
    url = oauth.authorize_url(provider, sign_state(f"{nonce}|{_safe_next(next)}"))
    resp = RedirectResponse(url, status_code=302)
    s = get_settings()
    resp.set_cookie(STATE_COOKIE, nonce, max_age=600, httponly=True, secure=s.cookie_secure, samesite="lax", path="/api/auth")
    return resp


@router.get("/oauth/{provider}/callback")
async def oauth_callback(
    provider: str, request: Request, db: DB,
    code: str | None = None, state: str | None = None, error: str | None = None,
) -> RedirectResponse:
    s = get_settings()
    front = s.frontend_url.rstrip("/")
    try:
        if error or not code or not state:
            raise AppError(400, "oauth_cancelled", "Sign-in was cancelled")
        value = read_state(state)
        nonce_cookie = request.cookies.get(STATE_COOKIE)
        if not value or not nonce_cookie or value.split("|", 1)[0] != nonce_cookie:
            raise AppError(400, "oauth_state", "Sign-in expired, please try again")
        next_path = value.split("|", 1)[1]
        profile = await oauth.fetch_profile(provider, code)
        user = auth_service.oauth_login(
            db, provider=provider, provider_user_id=profile.provider_user_id, email=profile.email,
            email_verified=profile.email_verified, name=profile.name, avatar_url=profile.avatar_url,
            username_hint=profile.username_hint, github_url=profile.github_url,
        )
    except AppError as exc:
        resp = RedirectResponse(f"{front}/login?{urlencode({'error': exc.message})}", status_code=302)
        resp.delete_cookie(STATE_COOKIE, path="/api/auth")
        return resp
    resp = RedirectResponse(f"{front}{next_path}", status_code=302)
    resp.delete_cookie(STATE_COOKIE, path="/api/auth")
    auth_service.set_session_cookie(resp, user)
    return resp
