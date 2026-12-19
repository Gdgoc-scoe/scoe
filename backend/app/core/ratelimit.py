import threading
import time
from collections import defaultdict, deque

from fastapi import Request, status

from app.core.config import get_settings
from app.core.errors import AppError


class SlidingWindowLimiter:
    """In-process limiter for auth endpoints. For multiple API workers, put a shared limiter
    (e.g. at the reverse proxy) in front as well — see docs/deployment.md."""

    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def hit(self, key: str, limit: int, window: float = 60.0) -> bool:
        now = time.monotonic()
        with self._lock:
            q = self._hits[key]
            while q and now - q[0] > window:
                q.popleft()
            if len(q) >= limit:
                return False
            q.append(now)
            return True

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


limiter = SlidingWindowLimiter()


def client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for")
    if fwd and get_settings().trust_proxy_headers:
        return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def auth_rate_limit(request: Request) -> None:
    key = f"{request.url.path}:{client_ip(request)}"
    if not limiter.hit(key, get_settings().auth_rate_limit_per_minute):
        raise AppError(status.HTTP_429_TOO_MANY_REQUESTS, "rate_limited", "Too many attempts. Try again in a minute.")
