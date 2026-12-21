import logging
from functools import lru_cache
from typing import Annotated, Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    """All configuration comes from environment variables (or backend/.env). See .env.example."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    environment: Literal["development", "test", "production"] = "development"
    database_url: str = "postgresql+psycopg://gdg:gdg@localhost:5432/gdg_scoe"

    # Sessions
    secret_key: str = Field(default="dev-only-change-me-dev-only-change-me", min_length=32)
    session_days: int = 7
    cookie_name: str = "gdg_session"
    cookie_secure: bool = False
    cookie_samesite: Literal["lax", "strict", "none"] = "lax"
    cookie_domain: str | None = None

    # URLs
    frontend_url: str = "http://localhost:5173"
    api_url: str = "http://localhost:8000"
    # Comma-separated in .env (e.g. CORS_ORIGINS=https://a.com,https://b.com); may be empty.
    cors_origins: Annotated[list[str], NoDecode] = Field(default_factory=list)

    # OAuth (optional — the buttons are hidden until these are set)
    google_client_id: str | None = None
    google_client_secret: str | None = None
    github_client_id: str | None = None
    github_client_secret: str | None = None

    # Storage: "local" (dev) or "supabase"
    storage_backend: Literal["local", "supabase"] = "local"
    media_root: str = "media"
    media_url: str = "/media"
    supabase_url: str | None = None
    supabase_service_key: str | None = None
    supabase_bucket: str = "gdg-scoe"
    max_upload_mb: int = 5

    # Abuse protection
    auth_rate_limit_per_minute: int = 10  # per account (e.g. sign-in attempts for one email)
    auth_ip_limit_per_minute: int = 300  # per IP — generous, since a campus can share one public IP
    # Only trust X-Forwarded-For when the API sits behind your own reverse proxy;
    # TRUSTED_PROXY_HOPS = number of proxies in front of the API (read from the right).
    trust_proxy_headers: bool = False
    trusted_proxy_hops: int = Field(default=1, ge=1, le=5)

    # Database connection pool (per API worker). Keep workers × (pool + overflow) under your
    # database's connection limit (e.g. Supabase/Neon free tiers allow ~60 direct connections).
    db_pool_size: int = Field(default=10, ge=1)
    db_max_overflow: int = Field(default=10, ge=0)
    db_pool_timeout: int = Field(default=10, ge=1)

    @field_validator("database_url", mode="before")
    @classmethod
    def _use_psycopg3(cls, v: object) -> object:
        # Hosted providers (Supabase, Neon, Render) hand out postgres:// or postgresql:// URLs.
        if isinstance(v, str):
            for prefix in ("postgres://", "postgresql://"):
                if v.startswith(prefix):
                    return "postgresql+psycopg://" + v[len(prefix):]
        return v

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _split(cls, v: object) -> object:
        if isinstance(v, str):
            return [o.strip() for o in v.split(",") if o.strip()]
        return v

    @property
    def allowed_origins(self) -> list[str]:
        return sorted({self.frontend_url.rstrip("/"), *[o.rstrip("/") for o in self.cors_origins]})

    @property
    def google_enabled(self) -> bool:
        return bool(self.google_client_id and self.google_client_secret)

    @property
    def github_enabled(self) -> bool:
        return bool(self.github_client_id and self.github_client_secret)


@lru_cache
def get_settings() -> Settings:
    s = Settings()
    if s.environment == "production" and s.secret_key.startswith("dev-only"):
        raise RuntimeError("SECRET_KEY must be set to a strong random value in production")
    if s.environment == "production" and not s.cookie_secure:
        logging.getLogger("app").warning("COOKIE_SECURE is off in production — sessions are sent over plain HTTP. Serve over HTTPS and set COOKIE_SECURE=true.")
    return s
