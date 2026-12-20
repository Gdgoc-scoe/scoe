"""Rewards shop: prizes members can redeem with the points they earned.

Points are never deducted from the ledger — the leaderboard stays a record of what people
earned. Spending is tracked here: a member's *available* coins are

    earned (SUM of points_entries) − coins held by pending requests − coins spent

where "spent" means requests an admin approved or fulfilled. Rejected and cancelled requests
release their coins (and stock) again.
"""

import enum
import uuid
from datetime import datetime

from sqlalchemy import Boolean, CheckConstraint, Enum, ForeignKey, Index, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, UTCDateTime, utcnow
from app.models.user import User


class RedemptionStatus(str, enum.Enum):
    pending = "pending"  # coins held, waiting for an admin to verify the member
    approved = "approved"  # verified; coins spent, prize to be handed over
    fulfilled = "fulfilled"  # prize handed over
    rejected = "rejected"  # coins and stock released
    cancelled = "cancelled"  # withdrawn by the member while pending; coins and stock released


HELD = (RedemptionStatus.pending,)
SPENT = (RedemptionStatus.approved, RedemptionStatus.fulfilled)
ACTIVE = HELD + SPENT  # statuses that count against stock and per-member limits

# Built-in pixel-art sprites the frontend can draw when a reward has no image.
REWARD_ICONS = ("gift", "trophy", "shirt", "sticker", "mug", "ticket", "badge", "star")


class Reward(Base):
    __tablename__ = "rewards"
    __table_args__ = (
        CheckConstraint("cost > 0", name="ck_rewards_cost_positive"),
        CheckConstraint("stock IS NULL OR stock >= 0", name="ck_rewards_stock_nonnegative"),
        Index("ix_rewards_active_sort", "is_active", "sort"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    title: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(String(500), default="")
    cost: Mapped[int] = mapped_column(Integer)
    stock: Mapped[int | None] = mapped_column(Integer)  # remaining units; NULL = unlimited
    per_user_limit: Mapped[int | None] = mapped_column(Integer, default=1)  # NULL = no limit
    image_url: Mapped[str | None] = mapped_column(String(1000))
    icon: Mapped[str] = mapped_column(String(20), default="gift")
    is_active: Mapped[bool] = mapped_column(Boolean, default=False)  # hidden until an admin publishes it
    sort: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, onupdate=utcnow)


class Redemption(Base):
    __tablename__ = "redemptions"
    __table_args__ = (
        Index("ix_redemptions_user_status", "user_id", "status"),
        Index("ix_redemptions_reward_status", "reward_id", "status"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    # RESTRICT: a reward with history can be hidden but never deleted, so receipts stay intact.
    reward_id: Mapped[int] = mapped_column(ForeignKey("rewards.id", ondelete="RESTRICT"))
    reward_title: Mapped[str] = mapped_column(String(120))  # snapshot at redemption time
    cost: Mapped[int] = mapped_column(Integer)  # snapshot — later price changes don't affect it
    status: Mapped[RedemptionStatus] = mapped_column(
        Enum(RedemptionStatus, name="redemption_status"), default=RedemptionStatus.pending, index=True
    )
    user_note: Mapped[str] = mapped_column(String(300), default="")
    admin_note: Mapped[str] = mapped_column(String(300), default="")
    decided_by_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    decided_at: Mapped[datetime | None] = mapped_column(UTCDateTime)
    fulfilled_at: Mapped[datetime | None] = mapped_column(UTCDateTime)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, index=True)

    user: Mapped[User] = relationship(foreign_keys=[user_id])
    decided_by: Mapped[User | None] = relationship(foreign_keys=[decided_by_id])
    reward: Mapped[Reward] = relationship()
