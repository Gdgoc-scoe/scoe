from app.models.user import Role
from app.services import auth_service
from tests.conftest import make_client, promote, register


def test_register_login_logout_and_me(client, app_):
    me = register(client, "asha")
    assert me["role"] == "participant" and me["has_password"] is True
    assert client.get("/api/auth/me").json()["username"] == "asha"

    client.post("/api/auth/logout")
    assert client.get("/api/auth/me").status_code == 401

    bad = client.post("/api/auth/login", json={"email": "asha@example.com", "password": "wrongpass1"})
    assert bad.status_code == 401 and bad.json()["error"]["code"] == "invalid_credentials"

    ok = client.post("/api/auth/login", json={"email": "ASHA@example.com", "password": "secret123!"})
    assert ok.status_code == 200
    assert client.get("/api/auth/me").status_code == 200


def test_register_validation_and_duplicates(client):
    register(client, "asha")
    other = make_client(client.app)
    r = other.post("/api/auth/register", json={"name": "A", "username": "x", "email": "nope", "password": "short"})
    assert r.status_code == 422
    fields = {d["field"] for d in r.json()["error"]["details"]}
    assert {"name", "username", "email", "password"} <= fields
    dup = other.post("/api/auth/register", json={"name": "Asha 2", "username": "asha2", "email": "asha@example.com", "password": "secret123!"})
    assert dup.status_code == 409 and dup.json()["error"]["code"] == "email_taken"


def test_unsafe_requests_need_client_header(app_):
    from fastapi.testclient import TestClient

    raw = TestClient(app_)
    r = raw.post("/api/auth/login", json={"email": "a@b.com", "password": "x"})
    assert r.status_code == 403 and r.json()["error"]["code"] == "csrf"


def test_login_rate_limited(client):
    for _ in range(10):
        client.post("/api/auth/login", json={"email": "who@example.com", "password": "nopenope1"})
    r = client.post("/api/auth/login", json={"email": "who@example.com", "password": "nopenope1"})
    assert r.status_code == 429


def test_shared_network_can_still_sign_in_many_accounts(client):
    """A campus shares one public IP: other accounts aren't blocked by one account's attempts."""
    for _ in range(11):
        client.post("/api/auth/login", json={"email": "who@example.com", "password": "nopenope1"})
    register(client, "asha")
    client.post("/api/auth/logout", headers={"X-GDG-Client": "web"})
    for i in range(30):  # 30 different people from the same IP
        r = client.post("/api/auth/login", json={"email": f"user{i}@example.com", "password": "nopenope1"})
        assert r.status_code == 401
    r = client.post("/api/auth/login", json={"email": "asha@example.com", "password": "secret123!"})
    assert r.status_code == 200


def test_client_ip_reads_forwarded_for_from_the_right(monkeypatch):
    from types import SimpleNamespace
    from app.core import ratelimit
    from app.core.config import get_settings
    s = get_settings()
    monkeypatch.setattr(s, "trust_proxy_headers", True)
    req = SimpleNamespace(headers={"x-forwarded-for": "6.6.6.6, 203.0.113.9"}, client=SimpleNamespace(host="10.0.0.2"))
    assert ratelimit.client_ip(req) == "203.0.113.9"  # the forged left-most entry is ignored
    monkeypatch.setattr(s, "trusted_proxy_hops", 2)
    assert ratelimit.client_ip(req) == "6.6.6.6"
    monkeypatch.setattr(s, "trust_proxy_headers", False)
    assert ratelimit.client_ip(req) == "10.0.0.2"


def test_password_change_signs_out_other_sessions(client, app_):
    register(client, "asha")
    other = make_client(app_)
    other.post("/api/auth/login", json={"email": "asha@example.com", "password": "secret123!"})
    assert other.get("/api/auth/me").status_code == 200
    r = client.post("/api/me/password", json={"current_password": "secret123!", "new_password": "newsecret456"})
    assert r.status_code == 200
    assert client.get("/api/auth/me").status_code == 200  # this device got a fresh cookie
    assert other.get("/api/auth/me").status_code == 401


def test_profile_update_and_theme(client):
    register(client, "asha")
    r = client.patch("/api/me", json={"name": "Asha K", "theme_preference": "dark", "github_url": "https://github.com/asha"})
    assert r.status_code == 200 and r.json()["theme_preference"] == "dark"
    bad = client.patch("/api/me", json={"github_url": "javascript:alert(1)"})
    assert bad.status_code == 422


def test_oauth_links_only_verified_emails(db, client):
    register(client, "asha")
    # Verified provider email links to the existing account
    u = auth_service.oauth_login(db, provider="github", provider_user_id="42", email="asha@example.com", email_verified=True,
                                 name="Asha", avatar_url=None, username_hint="asha-gh", github_url="https://github.com/asha-gh")
    assert u.username == "asha" and u.github_url == "https://github.com/asha-gh"
    # Same identity again → same user, no duplicate link
    u2 = auth_service.oauth_login(db, provider="github", provider_user_id="42", email=None, email_verified=False,
                                  name="", avatar_url=None, username_hint="")
    assert u2.id == u.id
    # Unverified email never links or creates
    import pytest
    from app.core.errors import AppError

    with pytest.raises(AppError):
        auth_service.oauth_login(db, provider="google", provider_user_id="g1", email="asha@example.com", email_verified=False,
                                 name="Mallory", avatar_url=None, username_hint="m")
    # New verified identity creates an account with a unique username
    n = auth_service.oauth_login(db, provider="google", provider_user_id="g2", email="new@example.com", email_verified=True,
                                 name="New Person", avatar_url="https://x/y.png", username_hint="asha")
    assert n.username.startswith("asha_") and n.password_hash is None


def test_oauth_start_redirects_only_when_configured(client):
    r = client.get("/api/auth/oauth/google/start", follow_redirects=False)
    assert r.status_code == 404  # no credentials in tests
    assert client.get("/api/auth/providers").json() == {"google": False, "github": False, "email": True}


def test_role_change_by_admin_invalidates_session(admin, app_, db):
    p = make_client(app_)
    me = register(p, "pat")
    r = admin.patch(f"/api/admin/users/{me['id']}", json={"role": "organizer"})
    assert r.status_code == 200 and r.json()["role"] == "organizer"
    assert p.get("/api/auth/me").status_code == 401  # must sign in again to pick up new rights


def test_participant_cannot_use_admin_api(client, db):
    register(client, "asha")
    assert client.get("/api/admin/events").status_code == 403
    promote(db, "asha", Role.organizer)
    assert client.get("/api/admin/events").status_code == 200
    me = client.get("/api/auth/me").json()
    assert client.patch(f"/api/admin/users/{me['id']}", json={"role": "admin"}).status_code == 403


def test_session_endpoint_is_null_for_visitors(client):
    assert client.get("/api/auth/session").json() is None
    register(client, "asha")
    assert client.get("/api/auth/session").json()["username"] == "asha"
