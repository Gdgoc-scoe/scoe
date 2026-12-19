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
    auth_rate_limit_per_minute: int = 10
    # Only trust X-Forwarded-For when the API sits behind your own reverse proxy.
    trust_proxy_headers: bool = False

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
    return s
