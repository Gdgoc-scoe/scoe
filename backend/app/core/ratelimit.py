import threading
import time
from collections import defaultdict, deque

from fastapi import Request, status

from app.core.config import get_settings
from app.core.errors import AppError


class SlidingWindowLimiter:
    """In-process limiter for auth endpoints (per API worker). For several workers or instances, also
    rate-limit /api/auth/* at the proxy or platform — see docs/deployment.md."""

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
    """The visitor's IP. Behind your own proxy (TRUST_PROXY_HEADERS=true) read X-Forwarded-For from the
    right: each proxy appends the address it saw, so the entries on the left can be forged by the client.
    TRUSTED_PROXY_HOPS is how many proxies you run in front of the API (1 for a single platform proxy)."""
    s = get_settings()
    fwd = request.headers.get("x-forwarded-for")
    if fwd and s.trust_proxy_headers:
        parts = [p.strip() for p in fwd.split(",") if p.strip()]
        if parts:
            return parts[max(0, len(parts) - s.trusted_proxy_hops)]
    return request.client.host if request.client else "unknown"


def auth_rate_limit(request: Request) -> None:
    """Per-IP cap on auth endpoints. Generous on purpose: a whole campus can share one public IP,
    so brute-force protection is per account (see account_rate_limit)."""
    key = f"ip:{request.url.path}:{client_ip(request)}"
    if not limiter.hit(key, get_settings().auth_ip_limit_per_minute):
        raise AppError(status.HTTP_429_TOO_MANY_REQUESTS, "rate_limited", "Too many attempts from your network. Try again in a minute.")


def account_rate_limit(action: str, account: str) -> None:
    """Per-account limit (e.g. sign-in attempts for one email), regardless of IP."""
    if not limiter.hit(f"acct:{action}:{account.strip().lower()}", get_settings().auth_rate_limit_per_minute):
        raise AppError(status.HTTP_429_TOO_MANY_REQUESTS, "rate_limited", "Too many attempts. Try again in a minute.")
