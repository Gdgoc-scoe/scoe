import re
import secrets

from fastapi import Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import AppError, conflict
from app.core.security import create_session_token, hash_password, verify_password
from app.models.user import OAuthAccount, User
from app.schemas.user import RegisterIn, UserMe


def normalise_email(email: str) -> str:
    return email.strip().lower()


def register(db: Session, data: RegisterIn, password_hash: str | None = None) -> User:
    email = normalise_email(data.email)
    if db.scalar(select(User).where(User.email == email)):
        raise conflict("email_taken", "An account with this email already exists")
    if db.scalar(select(User).where(User.username == data.username)):
        raise conflict("username_taken", "That username is taken")
    user = User(email=email, username=data.username, name=data.name.strip(), password_hash=password_hash or hash_password(data.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def find_for_login(db: Session, email: str) -> User | None:
    """Look the account up, then end the transaction so the DB connection goes back to the pool
    before the (slow) password check. expire_on_commit=False keeps the loaded fields usable."""
    user = db.scalar(select(User).where(User.email == normalise_email(email)))
    db.commit()
    return user


def finish_login(user: User | None, password_ok: bool) -> User:
    if not password_ok or not user:
        raise AppError(401, "invalid_credentials", "Incorrect email or password")
    if not user.is_active:
        raise AppError(403, "account_disabled", "This account has been disabled")
    return user


def authenticate(db: Session, email: str, password: str) -> User:
    user = db.scalar(select(User).where(User.email == normalise_email(email)))
    if not verify_password(password, user.password_hash if user else None) or not user:
        raise AppError(401, "invalid_credentials", "Incorrect email or password")
    if not user.is_active:
        raise AppError(403, "account_disabled", "This account has been disabled")
    return user


def set_session_cookie(response: Response, user: User) -> None:
    s = get_settings()
    response.set_cookie(
        s.cookie_name,
        create_session_token(user.id, user.session_version),
        max_age=s.session_days * 86400,
        httponly=True,
        secure=s.cookie_secure,
        samesite=s.cookie_samesite,
        domain=s.cookie_domain,
        path="/",
    )


def clear_session_cookie(response: Response) -> None:
    s = get_settings()
    response.delete_cookie(s.cookie_name, path="/", domain=s.cookie_domain, secure=s.cookie_secure, samesite=s.cookie_samesite)


def to_me(user: User) -> UserMe:
    return UserMe(
        id=user.id,
        username=user.username,
        name=user.name,
        avatar_url=user.avatar_url,
        github_url=user.github_url,
        email=user.email,
        role=user.role,
        theme_preference=user.theme_preference,
        has_password=bool(user.password_hash),
        providers=sorted({a.provider for a in user.oauth_accounts}),
        created_at=user.created_at,
    )


def unique_username(db: Session, seed: str) -> str:
    base = re.sub(r"[^a-z0-9_]", "", seed.lower().replace("-", "_").replace(".", "_"))[:24] or "member"
    if len(base) < 3:
        base = (base + "member")[:24]
    candidate = base
    while db.scalar(select(func.count()).select_from(User).where(User.username == candidate)):
        candidate = f"{base}_{secrets.randbelow(9000) + 1000}"
    return candidate


def oauth_login(
    db: Session, *, provider: str, provider_user_id: str, email: str | None, email_verified: bool, name: str,
    avatar_url: str | None, username_hint: str, github_url: str | None = None,
) -> User:
    """Find or create the user for an OAuth identity.

    Links to an existing account only when the provider reports the email as verified,
    so nobody can take over an email/password account with an unverified provider email."""
    acct = db.scalar(
        select(OAuthAccount).where(OAuthAccount.provider == provider, OAuthAccount.provider_user_id == provider_user_id)
    )
    # Some Google profile-picture links exceed the 1000-char column; skip them rather than fail sign-in.
    if avatar_url and len(avatar_url) > 1000:
        avatar_url = None
    if acct:
        user = acct.user
    else:
        user = None
        if email and email_verified:
            user = db.scalar(select(User).where(User.email == normalise_email(email)))
        if user is None:
            if not email or not email_verified:
                raise AppError(400, "email_unverified", f"Your {provider.title()} account has no verified email address")
            user = User(
                email=normalise_email(email),
                username=unique_username(db, username_hint or email.split("@")[0]),
                name=name or username_hint,
                avatar_url=avatar_url,
                github_url=github_url,
            )
            db.add(user)
            db.flush()
        db.add(OAuthAccount(user_id=user.id, provider=provider, provider_user_id=provider_user_id))
    if not user.avatar_url and avatar_url:
        user.avatar_url = avatar_url
    if github_url and not user.github_url:
        user.github_url = github_url
    if not user.is_active:
        raise AppError(403, "account_disabled", "This account has been disabled")
    db.commit()
    db.refresh(user)
    return user
