import uuid
from datetime import datetime

from sqlalchemy import JSON, Boolean, ForeignKey, Index, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, UTCDateTime, utcnow


class Event(Base):
    __tablename__ = "events"
    __table_args__ = (Index("ix_events_published_start", "is_published", "starts_at"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    title: Mapped[str] = mapped_column(String(200))
    summary: Mapped[str] = mapped_column(String(400), default="")
    description: Mapped[str] = mapped_column(Text, default="")
    category: Mapped[str] = mapped_column(String(40), default="workshop", index=True)
    format: Mapped[str] = mapped_column(String(10), default="offline")  # online | offline | hybrid
    venue: Mapped[str | None] = mapped_column(String(200))
    online_url: Mapped[str | None] = mapped_column(String(500))
    starts_at: Mapped[datetime] = mapped_column(UTCDateTime)
    ends_at: Mapped[datetime] = mapped_column(UTCDateTime)
    # Date proposed but not yet confirmed by the organisers — shown as "Proposed" everywhere.
    is_tentative: Mapped[bool] = mapped_column(Boolean, default=False)

    # Registration: "none" (no sign-up), "internal" (on this site), "external" (GDG Event Platform etc.)
    registration_mode: Mapped[str] = mapped_column(String(10), default="internal")
    registration_url: Mapped[str | None] = mapped_column(String(500))
    registration_open: Mapped[bool] = mapped_column(Boolean, default=True)
    capacity: Mapped[int | None] = mapped_column(Integer)

    banner_url: Mapped[str | None] = mapped_column(String(1000))
    recording_url: Mapped[str | None] = mapped_column(String(500))
    speakers: Mapped[list] = mapped_column(JSON, default=list)  # [{name, title, url}]
    resources: Mapped[list] = mapped_column(JSON, default=list)  # [{label, url}]

    is_published: Mapped[bool] = mapped_column(Boolean, default=False)
    is_archived: Mapped[bool] = mapped_column(Boolean, default=False)
    created_by_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, onupdate=utcnow)

    images: Mapped[list["EventImage"]] = relationship(
        back_populates="event", cascade="all, delete-orphan", order_by="EventImage.sort"
    )
    registrations: Mapped[list["Registration"]] = relationship(back_populates="event", cascade="all, delete-orphan")

    def status(self, now: datetime | None = None) -> str:
        now = now or utcnow()
        if self.is_archived or self.ends_at < now:
            return "past"
        if self.starts_at <= now <= self.ends_at:
            return "ongoing"
        return "upcoming"


class EventImage(Base):
    __tablename__ = "event_images"

    id: Mapped[int] = mapped_column(primary_key=True)
    event_id: Mapped[int] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"), index=True)
    url: Mapped[str] = mapped_column(String(1000))
    caption: Mapped[str] = mapped_column(String(200), default="")
    sort: Mapped[int] = mapped_column(Integer, default=0)

    event: Mapped[Event] = relationship(back_populates="images")


class Registration(Base):
    __tablename__ = "registrations"
    __table_args__ = (UniqueConstraint("user_id", "event_id", name="uq_registration_user_event"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    event_id: Mapped[int] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)

    event: Mapped[Event] = relationship(back_populates="registrations")
