import os
import secrets
from datetime import timedelta
from uuid import UUID

import anyio
import anyio.to_thread
import bcrypt
import jwt

from app.core.config import get_settings
from app.core.database import utcnow

ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=12)).decode("ascii")


def verify_password(password: str, hashed: str | None) -> bool:
    if not hashed:
        # Equalise timing for accounts without a password (OAuth-only).
        bcrypt.checkpw(b"x", bcrypt.hashpw(b"y", bcrypt.gensalt(rounds=4)))
        return False
    try:
        return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("ascii"))
    except ValueError:
        return False


_hash_slots: anyio.CapacityLimiter | None = None


def _slots() -> anyio.CapacityLimiter:
    """bcrypt is deliberately slow (~0.3 s of CPU). Run it in a small pool sized to the CPU so a rush
    of sign-ins queues here instead of tying up the threads (and DB connections) other pages need."""
    global _hash_slots
    if _hash_slots is None:
        _hash_slots = anyio.CapacityLimiter(max(1, os.cpu_count() or 1))
    return _hash_slots


async def check_password(password: str, hashed: str | None) -> bool:
    return await anyio.to_thread.run_sync(verify_password, password, hashed, limiter=_slots())


async def make_password_hash(password: str) -> str:
    return await anyio.to_thread.run_sync(hash_password, password, limiter=_slots())


def create_session_token(user_id: UUID, session_version: int) -> str:
    s = get_settings()
    now = utcnow()
    payload = {
        "sub": str(user_id),
        "sv": session_version,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(days=s.session_days)).timestamp()),
        "typ": "session",
    }
    return jwt.encode(payload, s.secret_key, algorithm=ALGORITHM)


def decode_session_token(token: str) -> dict | None:
    try:
        data = jwt.decode(token, get_settings().secret_key, algorithms=[ALGORITHM])
    except jwt.PyJWTError:
        return None
    return data if data.get("typ") == "session" else None


def sign_state(value: str, minutes: int = 10) -> str:
    """Short-lived signed value for the OAuth `state` round trip."""
    now = utcnow()
    return jwt.encode(
        {"v": value, "typ": "oauth_state", "exp": int((now + timedelta(minutes=minutes)).timestamp())},
        get_settings().secret_key,
        algorithm=ALGORITHM,
    )


def read_state(token: str) -> str | None:
    try:
        data = jwt.decode(token, get_settings().secret_key, algorithms=[ALGORITHM])
    except jwt.PyJWTError:
        return None
    return data.get("v") if data.get("typ") == "oauth_state" else None


def random_token(n: int = 24) -> str:
    return secrets.token_urlsafe(n)
