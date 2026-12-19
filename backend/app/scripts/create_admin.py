"""Create the first administrator (or promote an existing account).

    python -m app.scripts.create_admin --email you@example.com --name "Your Name" --username you

The password is read from a hidden prompt (or the ADMIN_PASSWORD env var for automation)."""

import argparse
import getpass
import os
import sys

from sqlalchemy import select

from app.core.database import session_factory
from app.core.security import hash_password
from app.models.user import Role, User
from app.services.auth_service import normalise_email, unique_username


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--email", required=True)
    p.add_argument("--name", default="Administrator")
    p.add_argument("--username", default=None)
    p.add_argument("--role", choices=["admin", "organizer"], default="admin")
    args = p.parse_args()

    db = session_factory()()
    try:
        email = normalise_email(args.email)
        user = db.scalar(select(User).where(User.email == email))
        if user:
            user.role = Role(args.role)
            user.session_version += 1
            print(f"Promoted existing account {email} to {args.role}.")
        else:
            password = os.environ.get("ADMIN_PASSWORD") or getpass.getpass("Password (min 8 chars): ")
            if len(password) < 8:
                sys.exit("Password must be at least 8 characters.")
            user = User(
                email=email,
                name=args.name,
                username=unique_username(db, args.username or email.split("@")[0]),
                password_hash=hash_password(password),
                role=Role(args.role),
            )
            db.add(user)
            print(f"Created {args.role} {email} (username: {user.username}).")
        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    main()
