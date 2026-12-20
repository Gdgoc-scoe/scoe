"""Deleting events and Arena activities together with everything that hangs off them.

An event takes with it: its registrations and gallery images, its Arena activities (with their
questions and submissions) and every points entry earned from the event or those activities —
so the leaderboard drops those points too. A delete that would remove real participation must be
confirmed explicitly (``force=True``); the API only allows it for admins.
"""

from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session

from app.core.errors import conflict
from app.models.arena import Activity, Submission
from app.models.event import Event, Registration
from app.models.scoring import PointsEntry
from app.schemas.cleanup import DeleteImpact


def _points_filter(event_ids: list[int], activity_ids: list[int]):
    conds = []
    if event_ids:
        conds.append(PointsEntry.event_id.in_(event_ids))
    if activity_ids:
        conds.append(PointsEntry.activity_id.in_(activity_ids))
    return or_(*conds) if conds else None


def _impact(db: Session, event_ids: list[int], activity_ids: list[int], registrations: int) -> DeleteImpact:
    submissions = db.scalar(select(func.count()).select_from(Submission).where(Submission.activity_id.in_(activity_ids))) if activity_ids else 0
    pf = _points_filter(event_ids, activity_ids)
    points_entries, points_total, members = (0, 0, 0)
    if pf is not None:
        points_entries, points_total, members = db.execute(
            select(func.count(), func.coalesce(func.sum(PointsEntry.points), 0), func.count(func.distinct(PointsEntry.user_id))).where(pf)
        ).one()
    return DeleteImpact(
        registrations=registrations or 0,
        activities=len(activity_ids),
        submissions=submissions or 0,
        points_entries=points_entries or 0,
        points_total=int(points_total or 0),
        members_affected=members or 0,
    )


def event_impact(db: Session, ev: Event) -> DeleteImpact:
    activity_ids = list(db.scalars(select(Activity.id).where(Activity.event_id == ev.id)))
    regs = db.scalar(select(func.count()).select_from(Registration).where(Registration.event_id == ev.id))
    return _impact(db, [ev.id], activity_ids, regs)


def activity_impact(db: Session, a: Activity) -> DeleteImpact:
    return _impact(db, [], [a.id], 0)


def _remove(db: Session, event_ids: list[int], activity_ids: list[int]) -> None:
    pf = _points_filter(event_ids, activity_ids)
    if pf is not None:
        db.execute(delete(PointsEntry).where(pf))
    if activity_ids:
        db.execute(delete(Submission).where(Submission.activity_id.in_(activity_ids)))
        for a in db.scalars(select(Activity).where(Activity.id.in_(activity_ids))):
            db.delete(a)  # questions/options go with it (ORM cascade)
    if event_ids:
        db.execute(delete(Registration).where(Registration.event_id.in_(event_ids)))
        for ev in db.scalars(select(Event).where(Event.id.in_(event_ids))):
            db.delete(ev)  # gallery images go with it (ORM cascade)


def delete_event(db: Session, ev: Event, force: bool) -> DeleteImpact:
    impact = event_impact(db, ev)
    if impact.has_participation and not force:
        raise conflict("has_participation", "This event has registrations, submissions or points — confirm to delete them too")
    _remove(db, [ev.id], list(db.scalars(select(Activity.id).where(Activity.event_id == ev.id))))
    db.commit()
    return impact


def delete_activity(db: Session, a: Activity, force: bool) -> DeleteImpact:
    impact = activity_impact(db, a)
    if impact.has_participation and not force:
        raise conflict("has_participation", "This activity has submissions or points — confirm to delete them too")
    _remove(db, [], [a.id])
    db.commit()
    return impact
