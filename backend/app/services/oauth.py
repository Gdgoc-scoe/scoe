"""Google and GitHub OAuth 2.0 (authorization-code flow).

Credentials come from GOOGLE_CLIENT_ID/SECRET and GITHUB_CLIENT_ID/SECRET. The redirect URI
registered with each provider must be  {API_URL}/api/auth/oauth/{provider}/callback ."""

from dataclasses import dataclass
from urllib.parse import urlencode

import httpx

from app.core.config import get_settings
from app.core.errors import AppError


@dataclass
class OAuthProfile:
    provider_user_id: str
    email: str | None
    email_verified: bool
    name: str
    avatar_url: str | None
    username_hint: str
    github_url: str | None = None


def redirect_uri(provider: str) -> str:
    return f"{get_settings().api_url.rstrip('/')}/api/auth/oauth/{provider}/callback"


def authorize_url(provider: str, state: str) -> str:
    s = get_settings()
    if provider == "google" and s.google_enabled:
        q = {
            "client_id": s.google_client_id,
            "redirect_uri": redirect_uri("google"),
            "response_type": "code",
            "scope": "openid email profile",
            "state": state,
            "prompt": "select_account",
        }
        return "https://accounts.google.com/o/oauth2/v2/auth?" + urlencode(q)
    if provider == "github" and s.github_enabled:
        q = {"client_id": s.github_client_id, "redirect_uri": redirect_uri("github"), "scope": "read:user user:email", "state": state}
        return "https://github.com/login/oauth/authorize?" + urlencode(q)
    raise AppError(404, "provider_unavailable", f"{provider.title()} sign-in is not configured")


async def fetch_profile(provider: str, code: str, client: httpx.AsyncClient | None = None) -> OAuthProfile:
    s = get_settings()
    own = client is None
    client = client or httpx.AsyncClient(timeout=10)
    try:
        if provider == "google":
            tok = await client.post(
                "https://oauth2.googleapis.com/token",
                data={
                    "code": code,
                    "client_id": s.google_client_id,
                    "client_secret": s.google_client_secret,
                    "redirect_uri": redirect_uri("google"),
                    "grant_type": "authorization_code",
                },
            )
            tok.raise_for_status()
            access = tok.json()["access_token"]
            info = (await client.get("https://openidconnect.googleapis.com/v1/userinfo", headers={"Authorization": f"Bearer {access}"})).json()
            return OAuthProfile(
                provider_user_id=str(info["sub"]),
                email=info.get("email"),
                email_verified=bool(info.get("email_verified")),
                name=info.get("name") or "",
                avatar_url=info.get("picture"),
                username_hint=(info.get("email") or "").split("@")[0],
            )
        if provider == "github":
            tok = await client.post(
                "https://github.com/login/oauth/access_token",
                data={"code": code, "client_id": s.github_client_id, "client_secret": s.github_client_secret, "redirect_uri": redirect_uri("github")},
                headers={"Accept": "application/json"},
            )
            tok.raise_for_status()
            access = tok.json().get("access_token")
            if not access:
                raise AppError(400, "oauth_failed", "GitHub sign-in was cancelled or expired")
            h = {"Authorization": f"Bearer {access}", "Accept": "application/vnd.github+json"}
            user = (await client.get("https://api.github.com/user", headers=h)).json()
            emails = (await client.get("https://api.github.com/user/emails", headers=h)).json()
            primary = next((e for e in emails if e.get("primary") and e.get("verified")), None) or next(
                (e for e in emails if e.get("verified")), None
            )
            return OAuthProfile(
                provider_user_id=str(user["id"]),
                email=primary["email"] if primary else None,
                email_verified=bool(primary),
                name=user.get("name") or user.get("login") or "",
                avatar_url=user.get("avatar_url"),
                username_hint=user.get("login") or "",
                github_url=user.get("html_url"),
            )
        raise AppError(404, "provider_unavailable", "Unknown sign-in provider")
    except httpx.HTTPError as exc:
        raise AppError(502, "oauth_failed", f"Could not complete {provider.title()} sign-in") from exc
    finally:
        if own:
            await client.aclose()
