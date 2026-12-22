"""Points ledger, leaderboards and achievements. All writes happen here, on the server."""

import uuid

from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import not_found
from app.models.arena import Activity, ActivityKind, Submission, SubmissionStatus
from app.models.event import Event, Registration
from app.models.scoring import Achievement, PointsEntry, UserAchievement
from app.models.user import User
from app.schemas.content import AchievementOut
from app.schemas.leaderboard import (
    AttemptRow,
    BadgeLite,
    Board,
    LeaderboardPage,
    LeaderboardRow,
    ParticipationRow,
    PointsHistoryRow,
    ProfileStats,
)

# Achievements the server grants automatically. Seeded by app.scripts.seed.
AUTOMATIC = {
    "first-steps": ("First Steps", "Completed your first Arena activity", "footprints", "#4285f4"),
    "perfect-score": ("Perfect Score", "Answered every question in a quiz correctly", "target", "#34a853"),
    "event-explorer": ("Event Explorer", "Registered for three events", "compass", "#fbbc05"),
    "podium": ("Podium", "Finished in the top three of an activity", "trophy", "#ea4335"),
}


def _uid(v: uuid.UUID | str) -> uuid.UUID:
    return v if isinstance(v, uuid.UUID) else uuid.UUID(str(v))


def award(
    db: Session, *, user_id: uuid.UUID | str, points: int, reason: str, source_key: str,
    event_id: int | None = None, activity_id: int | None = None, awarded_by: uuid.UUID | None = None,
) -> bool:
    """Add a ledger entry once. Returns False if `source_key` was already awarded."""
    if db.scalar(select(PointsEntry.id).where(PointsEntry.source_key == source_key)):
        return False
    try:
        with db.begin_nested():
            db.add(PointsEntry(user_id=_uid(user_id), points=points, reason=reason[:200], source_key=source_key,
                               event_id=event_id, activity_id=activity_id, awarded_by_id=awarded_by))
    except IntegrityError:  # concurrent duplicate
        return False
    return True


def points_for(db: Session, source_key: str) -> int:
    return db.scalar(select(PointsEntry.points).where(PointsEntry.source_key == source_key)) or 0


def grant(db: Session, user_id: uuid.UUID | str, code: str) -> bool:
    ach = db.scalar(select(Achievement).where(Achievement.code == code))
    if not ach:
        return False
    uid = _uid(user_id)
    if db.scalar(select(UserAchievement.id).where(UserAchievement.user_id == uid, UserAchievement.achievement_id == ach.id)):
        return False
    try:
        with db.begin_nested():
            db.add(UserAchievement(user_id=uid, achievement_id=ach.id))
    except IntegrityError:
        return False
    return True


def revoke(db: Session, user_id: uuid.UUID | str, code: str) -> bool:
    ach = db.scalar(select(Achievement).where(Achievement.code == code))
    if not ach:
        raise not_found("Achievement")
    ua = db.scalar(select(UserAchievement).where(UserAchievement.user_id == _uid(user_id), UserAchievement.achievement_id == ach.id))
    if not ua:
        return False
    db.delete(ua)
    db.commit()
    return True


def check_submission_achievements(db: Session, user_id: uuid.UUID | str, s: Submission) -> None:
    grant(db, user_id, "first-steps")
    if s.status == SubmissionStatus.evaluated and s.max_score and s.score == s.max_score:
        grant(db, user_id, "perfect-score")
    db.commit()


def check_registration_achievements(db: Session, user: User) -> None:
    n = db.scalar(select(func.count()).select_from(Registration).where(Registration.user_id == user.id)) or 0
    if n >= 3:
        grant(db, user.id, "event-explorer")
        db.commit()


# ---- leaderboards -------------------------------------------------------------


def _totals_stmt(board: Board, event_id: int | None):
    total = func.sum(PointsEntry.points).label("points")
    last = func.max(PointsEntry.created_at).label("last_at")
    stmt = (
        select(PointsEntry.user_id, total, last)
        .join(User, User.id == PointsEntry.user_id)
        .where(User.is_active.is_(True))
        .group_by(PointsEntry.user_id)
    )
    if board == "event" and event_id is not None:
        stmt = stmt.where(PointsEntry.event_id == event_id)
    elif board in ("quiz", "competition"):
        kinds = [ActivityKind.quiz] if board == "quiz" else [ActivityKind.submission, ActivityKind.external]
        stmt = stmt.join(Activity, Activity.id == PointsEntry.activity_id).where(Activity.kind.in_(kinds))
    return stmt


def _ranked(db: Session, board: Board, event_id: int | None) -> list[tuple[uuid.UUID, int, int]]:
    """[(user_id, points, rank)] — ties share a rank; earlier finish breaks ties in ordering."""
    rows = db.execute(_totals_stmt(board, event_id)).all()
    rows = [r for r in rows if (r.points or 0) > 0]
    rows.sort(key=lambda r: (-(r.points or 0), r.last_at))
    out = []
    prev = None
    rank = 0
    for i, r in enumerate(rows, start=1):
        if r.points != prev:
            rank, prev = i, r.points
        out.append((r.user_id, int(r.points), rank))
    return out


def _badges(db: Session, user_ids: list[uuid.UUID]) -> dict[uuid.UUID, list[BadgeLite]]:
    if not user_ids:
        return {}
    rows = db.execute(
        select(UserAchievement.user_id, Achievement)
        .join(Achievement, Achievement.id == UserAchievement.achievement_id)
        .where(UserAchievement.user_id.in_(user_ids))
        .order_by(UserAchievement.awarded_at)
    ).all()
    out: dict[uuid.UUID, list[BadgeLite]] = {}
    for uid, a in rows:
        out.setdefault(uid, []).append(BadgeLite(code=a.code, name=a.name, icon=a.icon, color=a.color))
    return out


def clear_points(db: Session, event_slug: str | None) -> int:
    """Delete leaderboard points: all of them, or only those counted for one event."""
    stmt = delete(PointsEntry)
    if event_slug:
        ev = db.scalar(select(Event).where(Event.slug == event_slug))
        if not ev:
            raise not_found("Event")
        stmt = stmt.where(PointsEntry.event_id == ev.id)
    n = db.execute(stmt.execution_options(synchronize_session=False)).rowcount or 0
    db.commit()
    return n


def leaderboard(db: Session, board: Board, event_slug: str | None, page: int, page_size: int, me: User | None) -> LeaderboardPage:
    event_id = None
    if board == "event":
        if not event_slug:
            return LeaderboardPage(board=board, event_slug=None, items=[], total=0, page=page, page_size=page_size, me=None)
        ev = db.scalar(select(Event).where(Event.slug == event_slug, Event.is_published.is_(True)))
        if not ev:
            raise not_found("Event")
        event_id = ev.id
    ranked = _ranked(db, board, event_id)
    window = ranked[(page - 1) * page_size : page * page_size]
    ids = [u for u, _, _ in window]
    me_row = next(((u, p, r) for u, p, r in ranked if me and u == me.id), None)
    if me_row and me_row[0] not in ids:
        ids_all = ids + [me_row[0]]
    else:
        ids_all = ids
    users = {u.id: u for u in db.scalars(select(User).where(User.id.in_(ids_all))).all()} if ids_all else {}
    badges = _badges(db, ids_all)

    def row(t: tuple[uuid.UUID, int, int]) -> LeaderboardRow:
        u = users[t[0]]
        return LeaderboardRow(rank=t[2], user_id=str(u.id), username=u.username, name=u.name, avatar_url=u.avatar_url,
                              points=t[1], achievements=badges.get(u.id, []))

    return LeaderboardPage(
        board=board, event_slug=event_slug, items=[row(t) for t in window], total=len(ranked), page=page,
        page_size=page_size, me=row(me_row) if me_row else None,
    )


def total_and_rank(db: Session, user_id: uuid.UUID) -> tuple[int, int | None]:
    for u, p, r in _ranked(db, "overall", None):
        if u == user_id:
            return p, r
    return 0, None


def profile_stats(db: Session, user: User) -> ProfileStats:
    total, rank = total_and_rank(db, user.id)
    events = db.execute(
        select(Event).join(Registration, Registration.event_id == Event.id).where(Registration.user_id == user.id).order_by(Event.starts_at.desc())
    ).scalars().all()
    attempts = db.execute(
        select(Submission, Activity, Event)
        .join(Activity, Activity.id == Submission.activity_id)
        .outerjoin(Event, Event.id == Activity.event_id)
        .where(Submission.user_id == user.id, Submission.status != SubmissionStatus.in_progress)
        .order_by(Submission.submitted_at.desc())
    ).all()
    achs = db.execute(
        select(Achievement).join(UserAchievement, UserAchievement.achievement_id == Achievement.id).where(UserAchievement.user_id == user.id)
    ).scalars().all()
    history = db.execute(
        select(PointsEntry, Event.title, Activity.title)
        .outerjoin(Event, Event.id == PointsEntry.event_id)
        .outerjoin(Activity, Activity.id == PointsEntry.activity_id)
        .where(PointsEntry.user_id == user.id)
        .order_by(PointsEntry.created_at.desc())
        .limit(100)
    ).all()
    return ProfileStats(
        total_points=total,
        rank=rank,
        events=[ParticipationRow(event_slug=e.slug, event_title=e.title, starts_at=e.starts_at, status=e.status()) for e in events],
        attempts=[
            AttemptRow(
                activity_id=a.id, activity_slug=a.slug, activity_title=a.title, kind=a.kind.value,
                event_title=ev.title if ev else None, status=s.status.value,
                score=s.score if (a.kind == ActivityKind.quiz or a.results_published) else None,
                max_score=s.max_score, submitted_at=s.submitted_at,
            )
            for s, a, ev in attempts
        ],
        achievements=[AchievementOut.model_validate(a) for a in achs],
        history=[
            PointsHistoryRow(points=p.points, reason=p.reason, event_title=et, activity_title=at, created_at=p.created_at)
            for p, et, at in history
        ],
    )
