"""The short public micro-cache: signed-out visitors share cached pages, signed-in users never do."""

from app.core.config import get_settings
from app.main import create_app, public_cache
from tests.conftest import make_client, register


def _app_with_cache(monkeypatch):
    monkeypatch.setattr(get_settings(), "environment", "production")
    public_cache.clear()
    return create_app()


def test_signed_out_requests_are_cached_with_security_headers(monkeypatch):
    c = make_client(_app_with_cache(monkeypatch))
    first = c.get("/api/events")
    second = c.get("/api/events")
    assert first.status_code == second.status_code == 200
    assert first.headers["x-cache"] == "MISS"
    assert second.headers["x-cache"] == "HIT"
    assert second.json() == first.json()
    assert second.headers["x-content-type-options"] == "nosniff"
    public_cache.clear()


def test_signed_in_and_private_routes_bypass_the_cache(monkeypatch):
    c = make_client(_app_with_cache(monkeypatch))
    register(c)  # sets the session cookie
    assert "x-cache" not in c.get("/api/events").headers
    assert "x-cache" not in c.get("/api/auth/me").headers
    public_cache.clear()
