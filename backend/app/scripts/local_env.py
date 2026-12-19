"""Prepare backend/.env for local development (used by setup.bat).

Creates .env from .env.example if missing, generates a real SECRET_KEY if the
placeholder is still there, and — unless you pass --postgres — points
DATABASE_URL at a local SQLite file so no database server is needed.
Existing non-placeholder values are left alone."""

import re
import secrets
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ENV, EXAMPLE = ROOT / ".env", ROOT / ".env.example"
DEFAULT_PG = "postgresql+psycopg://gdg:gdg@localhost:5432/gdg_scoe"


def set_var(text: str, key: str, value: str) -> str:
    line = f"{key}={value}"
    if re.search(rf"^{key}=.*$", text, flags=re.M):
        return re.sub(rf"^{key}=.*$", lambda _: line, text, flags=re.M)
    return text.rstrip("\n") + "\n" + line + "\n"


def get_var(text: str, key: str) -> str:
    m = re.search(rf"^{key}=(.*)$", text, flags=re.M)
    return m.group(1).strip() if m else ""


def main() -> None:
    if not ENV.exists():
        shutil.copy(EXAMPLE, ENV)
        print("Created backend/.env from .env.example")
    text = ENV.read_text(encoding="utf-8")

    key = get_var(text, "SECRET_KEY")
    if not key or key.startswith(("change-me", "dev-only")) or len(key) < 32:
        text = set_var(text, "SECRET_KEY", secrets.token_urlsafe(48))
        print("Generated a new SECRET_KEY")

    if "--postgres" not in sys.argv:
        url = get_var(text, "DATABASE_URL")
        if not url or url == DEFAULT_PG:
            text = set_var(text, "DATABASE_URL", "sqlite:///./gdg_scoe.db")
            print("Using local SQLite database backend/gdg_scoe.db")

    ENV.write_text(text, encoding="utf-8")
    print("DATABASE_URL =", get_var(text, "DATABASE_URL").split("@")[-1])


if __name__ == "__main__":
    main()
