import logging
import re
import threading
import time
from contextlib import asynccontextmanager
from pathlib import Path

import anyio.to_thread

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from app.api import admin, auth, live, public, rewards, users
from sqlalchemy import text

from app.core.config import get_settings
from app.core.database import get_engine
from app.core.errors import register_error_handlers

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("app")

CLIENT_HEADER = "x-gdg-client"
UNSAFE = {"POST", "PUT", "PATCH", "DELETE"}

# Public pages that every signed-out visitor sees identically. Each worker keeps them for a few
# seconds so a crowd of visitors doesn't recompute the same data (signed-in users bypass this).
PUBLIC_CACHE_TTL = 5.0
PUBLIC_CACHEABLE = re.compile(r"^/api/(site|home|resources|events|events/[\w-]+|leaderboard|arena/activities|arena/activities/[\w-]+/rankings|rewards)$")


class MicroCache:
    def __init__(self, max_items: int = 500) -> None:
        self._data: dict[str, tuple[float, int, bytes, str]] = {}
        self._lock = threading.Lock()
        self._max = max_items

    def get(self, key: str) -> tuple[int, bytes, str] | None:
        with self._lock:
            hit = self._data.get(key)
            if hit and hit[0] > time.monotonic():
                return hit[1], hit[2], hit[3]
            return None

    def put(self, key: str, status: int, body: bytes, media_type: str) -> None:
        with self._lock:
            if len(self._data) >= self._max:
                self._data.clear()
            self._data[key] = (time.monotonic() + PUBLIC_CACHE_TTL, status, body, media_type)

    def clear(self) -> None:
        with self._lock:
            self._data.clear()


public_cache = MicroCache()
SECURITY_HEADERS = {"X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin"}


def create_app() -> FastAPI:
    s = get_settings()

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        # Run at most as many blocking requests per worker as there are DB connections, so extra
        # requests queue here instead of timing out waiting for a connection.
        if not s.database_url.startswith("sqlite"):
            anyio.to_thread.current_default_thread_limiter().total_tokens = s.db_pool_size + s.db_max_overflow
        yield

    app = FastAPI(
        lifespan=lifespan,
        title="GDG On Campus SCOE API",
        version="1.0.0",
        description="Events, Arena, leaderboards and administration for GDG On Campus — SCOE.",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )
    register_error_handlers(app)

    @app.middleware("http")
    async def csrf_and_logging(request: Request, call_next):
        # Cookies carry the session, so unsafe requests must come from our own frontend:
        # browsers only send this custom header after a CORS preflight that allows our origin.
        if request.method in UNSAFE and request.url.path.startswith("/api/") and CLIENT_HEADER not in request.headers:
            return JSONResponse(status_code=403, content={"error": {"code": "csrf", "message": "Missing client header"}})
        start = time.perf_counter()
        cache_key = None
        if (
            request.method == "GET"
            and s.environment != "test"
            and s.cookie_name not in request.cookies
            and PUBLIC_CACHEABLE.match(request.url.path)
        ):
            cache_key = f"{request.url.path}?{request.url.query}"
            hit = public_cache.get(cache_key)
            if hit:
                return Response(content=hit[1], status_code=hit[0], media_type=hit[2], headers={"X-Cache": "HIT", **SECURITY_HEADERS})
        response = await call_next(request)
        if cache_key and response.status_code == 200 and "set-cookie" not in response.headers:
            body = b"".join([chunk async for chunk in response.body_iterator])  # type: ignore[attr-defined]
            media = response.headers.get("content-type", "application/json")
            public_cache.put(cache_key, 200, body, media)
            response = Response(content=body, status_code=200, media_type=media, headers={"X-Cache": "MISS"})
        log.info("%s %s %s %.0fms", request.method, request.url.path, response.status_code, (time.perf_counter() - start) * 1000)
        for k, v in SECURITY_HEADERS.items():
            response.headers.setdefault(k, v)
        return response

    app.add_middleware(
        CORSMiddleware,
        allow_origins=s.allowed_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Content-Type", "X-GDG-Client"],
    )

    for r in (auth.router, users.router, public.router, admin.router, live.router, rewards.router, rewards.admin_router):
        app.include_router(r, prefix="/api")

    @app.get("/api/health", tags=["site"])
    def health() -> JSONResponse:
        """Liveness + database check, for the platform's health probe / Docker HEALTHCHECK."""
        try:
            with get_engine().connect() as conn:
                conn.execute(text("SELECT 1"))
        except Exception:  # noqa: BLE001
            log.exception("Health check: database unreachable")
            return JSONResponse(status_code=503, content={"status": "error", "database": "unreachable"})
        return JSONResponse({"status": "ok", "database": "ok"})

    if s.storage_backend == "local":
        Path(s.media_root).mkdir(parents=True, exist_ok=True)
        app.mount(s.media_url, StaticFiles(directory=s.media_root), name="media")

    return app


app = create_app()
