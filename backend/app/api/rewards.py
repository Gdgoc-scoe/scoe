"""Rewards shop API (members) and the admin verification queue."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query, Request, status

from app.core.config import get_settings
from app.core.deps import DB, Admin, CurrentUser, OptionalUser
from app.core.errors import AppError
from app.core.ratelimit import limiter
from app.schemas.common import Message, Page
from app.schemas.rewards import (
    DecisionIn, RedeemIn, RedemptionAdmin, RedemptionOut, RedemptionReview, RewardAdmin, RewardIn, RewardOut, RewardsMe,
)
from app.services import rewards_service

router = APIRouter(prefix="/rewards", tags=["rewards"])
admin_router = APIRouter(prefix="/admin", tags=["admin"])


def redeem_rate_limit(request: Request, user: CurrentUser) -> None:
    """Per-member limit on redemption attempts (on top of the coin checks)."""
    limit = max(5, get_settings().auth_rate_limit_per_minute)
    if not limiter.hit(f"redeem:{user.id}", limit):
        raise AppError(status.HTTP_429_TOO_MANY_REQUESTS, "rate_limited", "Too many requests. Try again in a minute.")


# ---- members -----------------------------------------------------------------------------


@router.get("", response_model=list[RewardOut])
def shop(db: DB, me: OptionalUser) -> list[RewardOut]:
    return rewards_service.list_shop(db, me)


@router.get("/me", response_model=RewardsMe)
def my_rewards(db: DB, me: CurrentUser) -> RewardsMe:
    return rewards_service.my_rewards(db, me)


@router.post("/{reward_id}/redeem", response_model=RedemptionOut, status_code=201, dependencies=[Depends(redeem_rate_limit)])
def redeem(reward_id: int, data: RedeemIn, db: DB, me: CurrentUser) -> RedemptionOut:
    return rewards_service.redeem(db, me, reward_id, data.note)


@router.post("/redemptions/{redemption_id}/cancel", response_model=RedemptionOut)
def cancel(redemption_id: int, db: DB, me: CurrentUser) -> RedemptionOut:
    return rewards_service.cancel(db, me, redemption_id)


# ---- admins ------------------------------------------------------------------------------


@admin_router.get("/rewards", response_model=list[RewardAdmin])
def admin_rewards(db: DB, _: Admin) -> list[RewardAdmin]:
    return rewards_service.admin_list_rewards(db)


@admin_router.post("/rewards", response_model=RewardAdmin, status_code=201)
def admin_create_reward(data: RewardIn, db: DB, _: Admin) -> RewardAdmin:
    return rewards_service.create_reward(db, data)


@admin_router.put("/rewards/{reward_id}", response_model=RewardAdmin)
def admin_update_reward(reward_id: int, data: RewardIn, db: DB, _: Admin) -> RewardAdmin:
    return rewards_service.update_reward(db, reward_id, data)


@admin_router.delete("/rewards/{reward_id}", response_model=Message)
def admin_delete_reward(reward_id: int, db: DB, _: Admin) -> Message:
    rewards_service.delete_reward(db, reward_id)
    return Message(message="Deleted")


@admin_router.get("/redemptions", response_model=Page[RedemptionAdmin])
def admin_redemptions(
    db: DB, _: Admin,
    status_: Annotated[str | None, Query(alias="status")] = None,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 30,
) -> Page[RedemptionAdmin]:
    items, total = rewards_service.admin_list_redemptions(db, status_, page, page_size)
    return Page(items=items, total=total, page=page, page_size=page_size)


@admin_router.get("/redemptions/{redemption_id}", response_model=RedemptionReview)
def admin_review(redemption_id: int, db: DB, _: Admin) -> RedemptionReview:
    return rewards_service.review(db, redemption_id)


@admin_router.post("/redemptions/{redemption_id}/decision", response_model=RedemptionAdmin)
def admin_decide(redemption_id: int, data: DecisionIn, db: DB, admin: Admin) -> RedemptionAdmin:
    return rewards_service.decide(db, admin, redemption_id, data.approve, data.admin_note)


@admin_router.post("/redemptions/{redemption_id}/fulfil", response_model=RedemptionAdmin)
def admin_fulfil(redemption_id: int, db: DB, admin: Admin) -> RedemptionAdmin:
    return rewards_service.fulfil(db, admin, redemption_id)
