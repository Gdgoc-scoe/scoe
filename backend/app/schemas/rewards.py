import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, model_validator

from app.schemas.common import ORM, SafeUrl, Slug
from app.schemas.leaderboard import ProfileStats

Icon = Literal["gift", "trophy", "shirt", "sticker", "mug", "ticket", "badge", "star"]
Status = Literal["pending", "approved", "fulfilled", "rejected", "cancelled"]


class RewardIn(BaseModel):
    slug: Slug = Field(max_length=120)
    title: str = Field(min_length=2, max_length=120)
    description: str = Field(default="", max_length=500)
    cost: int = Field(ge=1, le=1_000_000)
    stock: int | None = Field(default=None, ge=0, le=1_000_000)  # None = unlimited
    per_user_limit: int | None = Field(default=1, ge=1, le=1000)  # None = no limit
    image_url: SafeUrl = None
    icon: Icon = "gift"
    is_active: bool = False
    sort: int = 0


class RewardOut(ORM):
    """What members see in the shop."""

    id: int
    slug: str
    title: str
    description: str
    cost: int
    stock: int | None
    per_user_limit: int | None
    image_url: str | None
    icon: str
    sold_out: bool = False
    # Filled in for signed-in members:
    my_active: int = 0  # requests of mine that count against the per-member limit
    can_redeem: bool = False
    blocked_reason: str | None = None  # why can_redeem is false (shown on the button)


class RewardAdmin(ORM):
    id: int
    slug: str
    title: str
    description: str
    cost: int
    stock: int | None
    per_user_limit: int | None
    image_url: str | None
    icon: str
    is_active: bool
    sort: int
    created_at: datetime
    pending: int = 0
    approved: int = 0
    fulfilled: int = 0


class Balance(BaseModel):
    earned: int  # lifetime points (same number as the leaderboard)
    held: int  # reserved by pending requests
    spent: int  # approved + fulfilled requests
    available: int  # what can be spent now (never below 0)


class RedeemIn(BaseModel):
    note: str = Field(default="", max_length=300)  # e.g. T-shirt size


class RedemptionOut(ORM):
    id: int
    reward_id: int
    reward_title: str
    cost: int
    status: Status
    user_note: str
    admin_note: str
    created_at: datetime
    decided_at: datetime | None
    fulfilled_at: datetime | None


class RewardsMe(BaseModel):
    balance: Balance
    redemptions: list[RedemptionOut]


class MemberLite(BaseModel):
    id: uuid.UUID
    username: str
    name: str
    email: str
    avatar_url: str | None
    joined_at: datetime


class RedemptionAdmin(RedemptionOut):
    member: MemberLite
    decided_by: str | None = None  # username


class Evidence(BaseModel):
    """Everything an admin needs to decide whether a member really earned the prize."""

    balance: Balance
    stats: ProfileStats  # rank, points history, events, attempts, achievements
    manual_points: int  # points added by organisers by hand (not by a quiz/activity result)
    other_redemptions: dict[str, int]  # this member's other requests by status
    flags: list[str]  # plain-language things worth a second look


class RedemptionReview(RedemptionAdmin):
    evidence: Evidence


class DecisionIn(BaseModel):
    approve: bool
    admin_note: str = Field(default="", max_length=300)

    @model_validator(mode="after")
    def _reason_for_rejection(self) -> "DecisionIn":
        if not self.approve and len(self.admin_note.strip()) < 3:
            raise ValueError("Give the member a short reason when rejecting")
        return self
