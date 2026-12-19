from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.content import Announcement, Resource, SiteSetting, SocialLink, Stat
from app.schemas.content import AnnouncementOut, HomeData, ResourceOut, Settings, SiteData, SocialLinkOut, StatOut
from app.services import event_service

SETTING_KEYS = ("contact_email", "campus")


def settings(db: Session) -> Settings:
    rows = {r.key: r.value for r in db.scalars(select(SiteSetting).where(SiteSetting.key.in_(SETTING_KEYS)))}
    return Settings(**{k: rows.get(k, "") for k in SETTING_KEYS})


def save_settings(db: Session, data: Settings) -> Settings:
    for k, v in data.model_dump().items():
        row = db.get(SiteSetting, k)
        if row:
            row.value = v
        else:
            db.add(SiteSetting(key=k, value=v))
    db.commit()
    return settings(db)


def social(db: Session) -> list[SocialLinkOut]:
    return [SocialLinkOut.model_validate(s) for s in db.scalars(select(SocialLink).order_by(SocialLink.sort, SocialLink.id))]


def site(db: Session) -> SiteData:
    return SiteData(social=social(db), settings=settings(db))


def resources(db: Session, kind: str | None = None, published_only: bool = True) -> list[ResourceOut]:
    stmt = select(Resource).order_by(Resource.sort, Resource.id)
    if published_only:
        stmt = stmt.where(Resource.is_published.is_(True))
    if kind:
        stmt = stmt.where(Resource.kind == kind)
    return [ResourceOut.model_validate(r) for r in db.scalars(stmt)]


def home(db: Session) -> HomeData:
    return HomeData(
        upcoming=event_service.next_upcoming(db),
        recent=event_service.recent_past(db, 6),
        stats=[StatOut.model_validate(s) for s in db.scalars(select(Stat).where(Stat.is_active.is_(True)).order_by(Stat.sort, Stat.id))],
        announcements=[
            AnnouncementOut.model_validate(a)
            for a in db.scalars(select(Announcement).where(Announcement.is_active.is_(True)).order_by(Announcement.created_at.desc()).limit(3))
        ],
        resources=resources(db)[:8],
        social=social(db),
        settings=settings(db),
    )
