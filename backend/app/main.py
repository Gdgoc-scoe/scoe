import logging
import time
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api import admin, auth, public, rewards, users
from app.core.config import get_settings
from app.core.errors import register_error_handlers

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("app")

CLIENT_HEADER = "x-gdg-client"
UNSAFE = {"POST", "PUT", "PATCH", "DELETE"}


def create_app() -> FastAPI:
    s = get_settings()
    app = FastAPI(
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
        response = await call_next(request)
        log.info("%s %s %s %.0fms", request.method, request.url.path, response.status_code, (time.perf_counter() - start) * 1000)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        return response

    app.add_middleware(
        CORSMiddleware,
        allow_origins=s.allowed_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Content-Type", "X-GDG-Client"],
    )

    for r in (auth.router, users.router, public.router, admin.router, rewards.router, rewards.admin_router):
        app.include_router(r, prefix="/api")

    @app.get("/api/health", tags=["site"])
    def health() -> dict:
        return {"status": "ok"}

    if s.storage_backend == "local":
        Path(s.media_root).mkdir(parents=True, exist_ok=True)
        app.mount(s.media_url, StaticFiles(directory=s.media_root), name="media")

    return app


app = create_app()
