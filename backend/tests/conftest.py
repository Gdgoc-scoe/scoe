import os
import tempfile
from collections.abc import Iterator
from datetime import timedelta

os.environ.setdefault("ENVIRONMENT", "test")
os.environ.setdefault("MEDIA_ROOT", tempfile.mkdtemp(prefix="gdg-media-"))
# Tests must not pick up OAuth credentials from a developer's local backend/.env
for _k in ("GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET"):
    os.environ[_k] = ""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text

import app.models  # noqa: F401
from app.core.database import Base, session_factory, set_engine, utcnow
from app.core.ratelimit import limiter
from app.main import create_app
from app.models import Activity, ActivityKind, Event, Option, Question
from app.models.user import Role, User
from app.scripts import seed

# Tests run against TEST_DATABASE_URL (Postgres in CI) or a throwaway SQLite file.
TEST_DB = os.environ.get("TEST_DATABASE_URL") or f"sqlite:///{tempfile.mkdtemp()}/test.db"
HEADERS = {"X-GDG-Client": "web"}


@pytest.fixture(scope="session")
def engine():
    eng = create_engine(TEST_DB, connect_args={"check_same_thread": False} if TEST_DB.startswith("sqlite") else {})
    set_engine(eng)
    Base.metadata.drop_all(eng)
    if eng.dialect.name == "postgresql":
        with eng.begin() as c:
            c.execute(text("DROP TYPE IF EXISTS user_role, activity_kind, submission_status, redemption_status CASCADE"))
    Base.metadata.create_all(eng)
    yield eng
    Base.metadata.drop_all(eng)


@pytest.fixture(autouse=True)
def clean(engine) -> Iterator[None]:
    limiter.reset()
    with engine.begin() as c:
        for t in reversed(Base.metadata.sorted_tables):
            c.execute(t.delete())
    seed.run()
    yield


@pytest.fixture
def db(engine):
    s = session_factory()()
    yield s
    s.close()


@pytest.fixture
def app_():
    return create_app()


def make_client(app_) -> TestClient:
    c = TestClient(app_)
    c.headers.update(HEADERS)
    return c


@pytest.fixture
def client(app_) -> TestClient:
    return make_client(app_)


def register(client: TestClient, username: str = "asha", email: str | None = None, password: str = "secret123!") -> dict:
    r = client.post(
        "/api/auth/register",
        json={"name": username.title(), "username": username, "email": email or f"{username}@example.com", "password": password},
    )
    assert r.status_code == 201, r.text
    return r.json()


def promote(db, username: str, role: Role) -> None:
    u = db.query(User).filter_by(username=username).one()
    u.role = role
    db.commit()


@pytest.fixture
def organizer(app_, db) -> TestClient:
    c = make_client(app_)
    register(c, "org", password="organiser1!")
    promote(db, "org", Role.organizer)
    # role change does not bump session_version here (direct DB edit), so the cookie stays valid
    return c


@pytest.fixture
def admin(app_, db) -> TestClient:
    c = make_client(app_)
    register(c, "boss", password="administrator1")
    promote(db, "boss", Role.admin)
    return c


def make_event(db, slug="devfest", start_offset=timedelta(days=-1), length=timedelta(days=3), **kw) -> Event:
    now = utcnow()
    ev = Event(slug=slug, title=kw.pop("title", "DevFest"), starts_at=now + start_offset, ends_at=now + start_offset + length,
               is_published=kw.pop("is_published", True), registration_mode=kw.pop("registration_mode", "internal"), **kw)
    db.add(ev)
    db.commit()
    return ev


def make_quiz(db, event: Event | None, slug="quiz-1", time_limit=120, **kw) -> Activity:
    a = Activity(event_id=event.id if event else None, slug=slug, title=kw.pop("title", "Warm-up Quiz"), kind=ActivityKind.quiz,
                 is_active=kw.pop("is_active", True), time_limit_seconds=time_limit, **kw)
    for i, (prompt, correct) in enumerate([("2+2?", 1), ("Capital of France?", 0), ("HTTP 404?", 2)]):
        q = Question(prompt=prompt, sort=i, points=1 if i < 2 else 2)
        q.options = [Option(text=f"opt{j}", is_correct=(j == correct), sort=j) for j in range(3)]
        a.questions.append(q)
    db.add(a)
    db.commit()
    return a


def correct_answers(db, activity: Activity) -> dict[str, int]:
    out = {}
    for q in db.query(Question).filter_by(activity_id=activity.id):
        out[str(q.id)] = next(o.id for o in q.options if o.is_correct)
    return out
