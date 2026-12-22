"""Live Arena rooms — temporary sync rooms for on-site gamified events."""

from __future__ import annotations

import enum
import uuid
from datetime import datetime

from sqlalchemy import JSON, Boolean, Enum, ForeignKey, Index, Integer, String, Text, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, UTCDateTime, utcnow


class RoomPhase(str, enum.Enum):
    waiting = "waiting"
    image_creation_1 = "image_creation_1"
    image_creation_2 = "image_creation_2"
    masterclass = "masterclass"
    murder_mystery = "murder_mystery"
    quiz = "quiz"
    finished = "finished"


class RoomSubphase(str, enum.Enum):
    idle = "idle"
    reveal = "reveal"
    writing = "writing"
    results = "results"


class LiveRoom(Base):
    __tablename__ = "live_rooms"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(12), unique=True, index=True)
    title: Mapped[str] = mapped_column(String(200))
    is_open: Mapped[bool] = mapped_column(Boolean, default=True)  # allow joins
    phase: Mapped[RoomPhase] = mapped_column(Enum(RoomPhase, name="live_room_phase"), default=RoomPhase.waiting)
    subphase: Mapped[RoomSubphase] = mapped_column(
        Enum(RoomSubphase, name="live_room_subphase"), default=RoomSubphase.idle
    )
    phase_started_at: Mapped[datetime | None] = mapped_column(UTCDateTime)
    phase_deadline_at: Mapped[datetime | None] = mapped_column(UTCDateTime)
    # Event configs: image_creation_1/2, masterclass, murder_mystery, quiz
    config: Mapped[dict] = mapped_column(JSON, default=dict)
    # Points scored in the room count on this event's leaderboard too.
    event_id: Mapped[int | None] = mapped_column(ForeignKey("events.id", ondelete="SET NULL"), index=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)

    members: Mapped[list["LiveRoomMember"]] = relationship(back_populates="room", cascade="all, delete-orphan")
    submissions: Mapped[list["LiveRoundSubmission"]] = relationship(
        back_populates="room", cascade="all, delete-orphan"
    )


class LiveRoomMember(Base):
    __tablename__ = "live_room_members"
    __table_args__ = (
        UniqueConstraint("room_id", "user_id", name="uq_live_member"),
        Index("ix_live_members_room_points", "room_id", "total_points"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    room_id: Mapped[int] = mapped_column(ForeignKey("live_rooms.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    display_name: Mapped[str] = mapped_column(String(120))
    total_points: Mapped[int] = mapped_column(Integer, default=0)
    joined_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)

    room: Mapped[LiveRoom] = relationship(back_populates="members")


class LiveRoundSubmission(Base):
    __tablename__ = "live_round_submissions"
    __table_args__ = (
        UniqueConstraint("room_id", "user_id", "round_key", name="uq_live_round_submit"),
        Index("ix_live_subs_room_round", "room_id", "round_key"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    room_id: Mapped[int] = mapped_column(ForeignKey("live_rooms.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    round_key: Mapped[str] = mapped_column(String(40))  # image_creation_1 | image_creation_2 | murder_mystery | quiz
    content: Mapped[str] = mapped_column(Text, default="")  # structured answer / notes; quiz: answers as JSON
    image_url: Mapped[str | None] = mapped_column(String(1000))  # uploaded result screenshot / artifact
    link_url: Mapped[str | None] = mapped_column(String(1000))  # optional share link
    score: Mapped[int | None] = mapped_column(Integer)  # null until scored
    max_score: Mapped[int] = mapped_column(Integer, default=100)
    scored_at: Mapped[datetime | None] = mapped_column(UTCDateTime)
    submitted_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)

    room: Mapped[LiveRoom] = relationship(back_populates="submissions")
