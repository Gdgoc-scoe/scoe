from datetime import datetime

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.database import utcnow
from app.core.errors import bad_request, conflict, not_found
from app.models.arena import Activity, Question
from app.models.event import Event, EventImage, Registration
from app.models.user import User
from app.schemas.event import EventAdmin, EventCard, EventDetail, EventImageOut, EventIn, LinkItem, Speaker
from app.services import arena_service


def registered_count(db: Session, event_id: int) -> int:
    return db.scalar(select(func.count()).select_from(Registration).where(Registration.event_id == event_id)) or 0


def registration_status(ev: Event, count: int | None = None, now: datetime | None = None) -> str:
    if ev.registration_mode == "none":
        return "none"
    if ev.status(now) == "past":
        return "closed"
    if ev.registration_mode == "external":
        return "external" if ev.registration_open else "closed"
    if not ev.registration_open:
        return "closed"
    if ev.capacity and count is not None and count >= ev.capacity:
        return "full"
    return "open"


def to_card(ev: Event, count: int | None = None, now: datetime | None = None) -> EventCard:
    return EventCard(
        id=ev.id,
        slug=ev.slug,
        title=ev.title,
        summary=ev.summary,
        category=ev.category,
        format=ev.format,
        venue=ev.venue,
        starts_at=ev.starts_at,
        ends_at=ev.ends_at,
        is_tentative=ev.is_tentative,
        banner_url=ev.banner_url,
        status=ev.status(now),
        registration_mode=ev.registration_mode,
        registration_open=ev.registration_open,
        registration_url=ev.registration_url if ev.registration_mode == "external" else None,
        registration_status=registration_status(ev, count, now),
    )


def published_query():
    return select(Event).where(Event.is_published.is_(True))


def list_public(db: Session, status: str | None = None, category: str | None = None, q: str | None = None) -> list[EventCard]:
    now = utcnow()
    stmt = published_query()
    if status == "upcoming":
        stmt = stmt.where(Event.starts_at > now, Event.is_archived.is_(False)).order_by(Event.starts_at.asc())
    elif status == "ongoing":
        stmt = stmt.where(Event.starts_at <= now, Event.ends_at >= now, Event.is_archived.is_(False)).order_by(Event.starts_at.asc())
    elif status == "past":
        stmt = stmt.where(or_(Event.ends_at < now, Event.is_archived.is_(True))).order_by(Event.starts_at.desc())
    else:
        stmt = stmt.order_by(Event.starts_at.desc())
    # A proposed date that has passed without being confirmed says nothing about whether the event
    # happened, so it stays out of public lists until organisers update it.
    stmt = stmt.where(or_(Event.is_tentative.is_(False), Event.ends_at >= now))
    if category:
        stmt = stmt.where(Event.category == category)
    if q:
        like = f"%{q.strip().lower()}%"
        stmt = stmt.where(or_(func.lower(Event.title).like(like), func.lower(Event.summary).like(like), func.lower(Event.category).like(like)))
    events = db.scalars(stmt.limit(200)).all()
    counts = _counts(db, [e.id for e in events])
    return [to_card(e, counts.get(e.id, 0), now) for e in events]


def _counts(db: Session, ids: list[int]) -> dict[int, int]:
    if not ids:
        return {}
    rows = db.execute(
        select(Registration.event_id, func.count()).where(Registration.event_id.in_(ids)).group_by(Registration.event_id)
    ).all()
    return {eid: c for eid, c in rows}


def next_upcoming(db: Session) -> EventCard | None:
    """Ongoing event first, otherwise the next one to start."""
    now = utcnow()
    ev = db.scalar(
        published_query()
        .where(Event.is_archived.is_(False), Event.ends_at >= now)
        .order_by(Event.starts_at.asc())
        .limit(1)
    )
    return to_card(ev, registered_count(db, ev.id), now) if ev else None


def recent_past(db: Session, limit: int = 6) -> list[EventCard]:
    return list_public(db, status="past")[:limit]


def get_published(db: Session, slug: str) -> Event:
    ev = db.scalar(published_query().where(Event.slug == slug).options(selectinload(Event.images)))
    if not ev:
        raise not_found("Event")
    return ev


def detail(db: Session, slug: str, user: User | None) -> EventDetail:
    ev = get_published(db, slug)
    count = registered_count(db, ev.id)
    is_reg = bool(
        user and db.scalar(select(Registration.id).where(Registration.event_id == ev.id, Registration.user_id == user.id))
    )
    acts = db.scalars(
        select(Activity).where(Activity.event_id == ev.id).options(selectinload(Activity.questions)).order_by(Activity.starts_at.asc().nullslast(), Activity.id)
    ).all()
    card = to_card(ev, count)
    return EventDetail(
        **card.model_dump(),
        description=ev.description,
        online_url=ev.online_url if is_reg or ev.registration_mode != "internal" else None,
        capacity=ev.capacity,
        registered_count=count,
        is_registered=is_reg,
        recording_url=ev.recording_url,
        speakers=[Speaker(**s) for s in ev.speakers or []],
        resources=[LinkItem(**r) for r in ev.resources or []],
        images=[EventImageOut.model_validate(i) for i in ev.images],
        activities=[arena_service.to_card(a, ev) for a in acts],
    )


def register_user(db: Session, slug: str, user: User) -> EventDetail:
    ev = get_published(db, slug)
    count = registered_count(db, ev.id)
    status = registration_status(ev, count)
    if status != "open":
        raise bad_request("registration_unavailable", {
            "none": "This event doesn't need registration",
            "external": "Register for this event on the external page",
            "closed": "Registration for this event is closed",
            "full": "This event is full",
        }.get(status, "Registration unavailable"))
    if db.scalar(select(Registration.id).where(Registration.event_id == ev.id, Registration.user_id == user.id)):
        raise conflict("already_registered", "You're already registered for this event")
    db.add(Registration(event_id=ev.id, user_id=user.id))
    db.commit()
    from app.services.scoring_service import check_registration_achievements

    check_registration_achievements(db, user)
    return detail(db, slug, user)


def unregister_user(db: Session, slug: str, user: User) -> EventDetail:
    ev = get_published(db, slug)
    reg = db.scalar(select(Registration).where(Registration.event_id == ev.id, Registration.user_id == user.id))
    if not reg:
        raise not_found("Registration")
    if ev.status() != "upcoming":
        raise bad_request("too_late", "You can only cancel before the event starts")
    db.delete(reg)
    db.commit()
    return detail(db, slug, user)


# ---- admin -----------------------------------------------------------------


def to_admin(db: Session, ev: Event) -> EventAdmin:
    return EventAdmin(
        id=ev.id,
        slug=ev.slug,
        title=ev.title,
        summary=ev.summary,
        description=ev.description,
        category=ev.category,
        format=ev.format,  # type: ignore[arg-type]
        venue=ev.venue,
        online_url=ev.online_url,
        starts_at=ev.starts_at,
        ends_at=ev.ends_at,
        is_tentative=ev.is_tentative,
        registration_mode=ev.registration_mode,  # type: ignore[arg-type]
        registration_url=ev.registration_url,
        registration_open=ev.registration_open,
        capacity=ev.capacity,
        banner_url=ev.banner_url,
        recording_url=ev.recording_url,
        speakers=[Speaker(**s) for s in ev.speakers or []],
        resources=[LinkItem(**r) for r in ev.resources or []],
        is_published=ev.is_published,
        is_archived=ev.is_archived,
        status=ev.status(),
        registered_count=registered_count(db, ev.id),
        images=[EventImageOut.model_validate(i) for i in ev.images],
        created_at=ev.created_at,
    )


def _apply(ev: Event, data: EventIn) -> None:
    d = data.model_dump()
    d["speakers"] = [s.model_dump() for s in data.speakers]
    d["resources"] = [r.model_dump() for r in data.resources]
    for k, v in d.items():
        setattr(ev, k, v)


def create(db: Session, data: EventIn, user: User) -> Event:
    if db.scalar(select(Event.id).where(Event.slug == data.slug)):
        raise conflict("slug_taken", "Another event already uses that URL slug")
    ev = Event(created_by_id=user.id)
    _apply(ev, data)
    db.add(ev)
    db.commit()
    db.refresh(ev)
    return ev


def update(db: Session, event_id: int, data: EventIn) -> Event:
    ev = db.get(Event, event_id)
    if not ev:
        raise not_found("Event")
    clash = db.scalar(select(Event.id).where(Event.slug == data.slug, Event.id != event_id))
    if clash:
        raise conflict("slug_taken", "Another event already uses that URL slug")
    _apply(ev, data)
    db.commit()
    db.refresh(ev)
    return ev


def add_image(db: Session, event_id: int, url: str, caption: str) -> Event:
    ev = db.get(Event, event_id)
    if not ev:
        raise not_found("Event")
    ev.images.append(EventImage(url=url, caption=caption, sort=len(ev.images)))
    db.commit()
    db.refresh(ev)
    return ev


def question_count(db: Session, activity_id: int) -> int:
    return db.scalar(select(func.count()).select_from(Question).where(Question.activity_id == activity_id)) or 0
