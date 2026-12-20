"""Rewards shop rules. Every coin calculation and stock change happens here, on the server.

Concurrency: a redemption locks the member's row and the reward's row (SELECT … FOR UPDATE on
PostgreSQL; SQLite serialises writes anyway), so two requests sent at the same moment can't
spend the same coins twice or take the last unit of stock twice.
"""

import uuid
from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.database import utcnow
from app.core.errors import bad_request, conflict, forbidden, not_found
from app.models.event import Registration
from app.models.rewards import ACTIVE, HELD, SPENT, Redemption, RedemptionStatus, Reward
from app.models.scoring import PointsEntry
from app.models.user import User
from app.schemas.rewards import (
    Balance, Evidence, MemberLite, RedemptionAdmin, RedemptionOut, RedemptionReview, RewardAdmin, RewardIn,
    RewardOut, RewardsMe,
)
from app.services import scoring_service

NEW_ACCOUNT_DAYS = 14


# ---- balance ---------------------------------------------------------------------------


def balance(db: Session, user_id: uuid.UUID) -> Balance:
    earned = db.scalar(select(func.coalesce(func.sum(PointsEntry.points), 0)).where(PointsEntry.user_id == user_id)) or 0
    rows = db.execute(
        select(Redemption.status, func.coalesce(func.sum(Redemption.cost), 0))
        .where(Redemption.user_id == user_id, Redemption.status.in_(ACTIVE))
        .group_by(Redemption.status)
    ).all()
    by = {status: int(total) for status, total in rows}
    held = sum(by.get(s, 0) for s in HELD)
    spent = sum(by.get(s, 0) for s in SPENT)
    return Balance(earned=int(earned), held=held, spent=spent, available=max(0, int(earned) - held - spent))


def _active_count(db: Session, user_id: uuid.UUID, reward_id: int) -> int:
    return db.scalar(
        select(func.count()).select_from(Redemption)
        .where(Redemption.user_id == user_id, Redemption.reward_id == reward_id, Redemption.status.in_(ACTIVE))
    ) or 0


# ---- shop (members) -------------------------------------------------------------------


def list_shop(db: Session, me: User | None) -> list[RewardOut]:
    rewards = db.execute(select(Reward).where(Reward.is_active.is_(True)).order_by(Reward.sort, Reward.cost, Reward.id)).scalars().all()
    bal = balance(db, me.id) if me else None
    mine: dict[int, int] = {}
    if me:
        mine = dict(db.execute(
            select(Redemption.reward_id, func.count())
            .where(Redemption.user_id == me.id, Redemption.status.in_(ACTIVE))
            .group_by(Redemption.reward_id)
        ).all())
    out = []
    for r in rewards:
        item = RewardOut.model_validate(r)
        item.sold_out = r.stock is not None and r.stock <= 0
        if me and bal:
            item.my_active = mine.get(r.id, 0)
            reason = _block_reason(r, bal.available, item.my_active)
            item.can_redeem = reason is None
            item.blocked_reason = reason
        else:
            item.blocked_reason = "Sign in to redeem"
        out.append(item)
    return out


def _block_reason(r: Reward, available: int, my_active: int) -> str | None:
    if r.stock is not None and r.stock <= 0:
        return "Sold out"
    if r.per_user_limit is not None and my_active >= r.per_user_limit:
        return "Limit reached"
    if available < r.cost:
        return f"Need {r.cost - available} more"
    return None


def my_rewards(db: Session, me: User) -> RewardsMe:
    rows = db.execute(select(Redemption).where(Redemption.user_id == me.id).order_by(Redemption.created_at.desc()).limit(100)).scalars().all()
    return RewardsMe(balance=balance(db, me.id), redemptions=[RedemptionOut.model_validate(r) for r in rows])


def redeem(db: Session, me: User, reward_id: int, note: str) -> RedemptionOut:
    # Lock order is always member → reward, so concurrent requests can't deadlock.
    db.execute(select(User.id).where(User.id == me.id).with_for_update())
    reward = db.execute(select(Reward).where(Reward.id == reward_id).with_for_update()).scalar_one_or_none()
    if not reward or not reward.is_active:
        raise not_found("Reward")
    if reward.stock is not None and reward.stock <= 0:
        raise conflict("sold_out", "This reward is sold out")
    if reward.per_user_limit is not None and _active_count(db, me.id, reward.id) >= reward.per_user_limit:
        raise conflict("limit_reached", "You've already claimed this reward the maximum number of times")
    bal = balance(db, me.id)
    if bal.available < reward.cost:
        raise conflict("insufficient_points", f"You need {reward.cost - bal.available} more points for this reward")

    red = Redemption(user_id=me.id, reward_id=reward.id, reward_title=reward.title, cost=reward.cost, user_note=note.strip())
    if reward.stock is not None:
        reward.stock -= 1
    db.add(red)
    db.commit()
    db.refresh(red)
    return RedemptionOut.model_validate(red)


def _release_stock(db: Session, reward_id: int) -> None:
    reward = db.execute(select(Reward).where(Reward.id == reward_id).with_for_update()).scalar_one()
    if reward.stock is not None:
        reward.stock += 1


def cancel(db: Session, me: User, redemption_id: int) -> RedemptionOut:
    red = db.execute(select(Redemption).where(Redemption.id == redemption_id).with_for_update()).scalar_one_or_none()
    if not red or red.user_id != me.id:
        raise not_found("Request")
    if red.status != RedemptionStatus.pending:
        raise conflict("not_pending", "Only pending requests can be cancelled")
    red.status = RedemptionStatus.cancelled
    _release_stock(db, red.reward_id)
    db.commit()
    db.refresh(red)
    return RedemptionOut.model_validate(red)


# ---- admin: rewards ---------------------------------------------------------------------


def _with_counts(db: Session, rewards: list[Reward]) -> list[RewardAdmin]:
    counts: dict[tuple[int, str], int] = {}
    if rewards:
        for rid, status, n in db.execute(
            select(Redemption.reward_id, Redemption.status, func.count())
            .where(Redemption.reward_id.in_([r.id for r in rewards]))
            .group_by(Redemption.reward_id, Redemption.status)
        ).all():
            counts[(rid, status.value)] = n
    out = []
    for r in rewards:
        row = RewardAdmin.model_validate(r)
        row.pending = counts.get((r.id, "pending"), 0)
        row.approved = counts.get((r.id, "approved"), 0)
        row.fulfilled = counts.get((r.id, "fulfilled"), 0)
        out.append(row)
    return out


def admin_list_rewards(db: Session) -> list[RewardAdmin]:
    return _with_counts(db, list(db.execute(select(Reward).order_by(Reward.sort, Reward.id)).scalars().all()))


def create_reward(db: Session, data: RewardIn) -> RewardAdmin:
    if db.scalar(select(Reward.id).where(Reward.slug == data.slug)):
        raise conflict("slug_taken", "Another reward already uses this slug")
    r = Reward(**data.model_dump())
    db.add(r)
    db.commit()
    db.refresh(r)
    return _with_counts(db, [r])[0]


def update_reward(db: Session, reward_id: int, data: RewardIn) -> RewardAdmin:
    r = db.execute(select(Reward).where(Reward.id == reward_id).with_for_update()).scalar_one_or_none()
    if not r:
        raise not_found("Reward")
    if data.slug != r.slug and db.scalar(select(Reward.id).where(Reward.slug == data.slug)):
        raise conflict("slug_taken", "Another reward already uses this slug")
    for k, v in data.model_dump().items():
        setattr(r, k, v)
    db.commit()
    db.refresh(r)
    return _with_counts(db, [r])[0]


def delete_reward(db: Session, reward_id: int) -> None:
    r = db.get(Reward, reward_id)
    if not r:
        raise not_found("Reward")
    if db.scalar(select(func.count()).select_from(Redemption).where(Redemption.reward_id == reward_id)):
        raise conflict("has_redemptions", "This reward has requests — hide it instead of deleting it, so members keep their receipts")
    db.delete(r)
    db.commit()


# ---- admin: verification queue --------------------------------------------------------------


def _member(u: User) -> MemberLite:
    return MemberLite(id=u.id, username=u.username, name=u.name, email=u.email, avatar_url=u.avatar_url, joined_at=u.created_at)


def _admin_row(r: Redemption) -> RedemptionAdmin:
    base = RedemptionOut.model_validate(r).model_dump()
    return RedemptionAdmin(**base, member=_member(r.user), decided_by=r.decided_by.username if r.decided_by else None)


def admin_list_redemptions(db: Session, status: str | None, page: int, page_size: int) -> tuple[list[RedemptionAdmin], int]:
    q = select(Redemption)
    if status:
        try:
            q = q.where(Redemption.status == RedemptionStatus(status))
        except ValueError as e:
            raise bad_request("bad_status", "Unknown status") from e
    total = db.scalar(select(func.count()).select_from(q.subquery())) or 0
    # Oldest pending first (a queue); otherwise newest first.
    order = Redemption.created_at.asc() if status == "pending" else Redemption.created_at.desc()
    rows = db.execute(
        q.options(selectinload(Redemption.user), selectinload(Redemption.decided_by)).order_by(order).offset((page - 1) * page_size).limit(page_size)
    ).scalars().all()
    return [_admin_row(r) for r in rows], total


def review(db: Session, redemption_id: int) -> RedemptionReview:
    r = db.get(Redemption, redemption_id)
    if not r:
        raise not_found("Request")
    member = r.user
    bal = balance(db, member.id)
    stats = scoring_service.profile_stats(db, member)
    manual = db.scalar(
        select(func.coalesce(func.sum(PointsEntry.points), 0))
        .where(PointsEntry.user_id == member.id, PointsEntry.awarded_by_id.is_not(None), PointsEntry.activity_id.is_(None))
    ) or 0
    others = dict(
        (s.value, n) for s, n in db.execute(
            select(Redemption.status, func.count()).where(Redemption.user_id == member.id, Redemption.id != r.id).group_by(Redemption.status)
        ).all()
    )
    registrations = db.scalar(select(func.count()).select_from(Registration).where(Registration.user_id == member.id)) or 0

    flags: list[str] = []
    if utcnow() - member.created_at < timedelta(days=NEW_ACCOUNT_DAYS):
        flags.append(f"Account is less than {NEW_ACCOUNT_DAYS} days old")
    if bal.earned and manual * 2 > bal.earned:
        flags.append("More than half of their points were added by hand rather than earned in an activity")
    if registrations == 0:
        flags.append("Hasn't registered for any event")
    if not stats.attempts:
        flags.append("Hasn't completed any Arena activity")
    if others.get("rejected"):
        flags.append(f"{others['rejected']} earlier request(s) were rejected")
    if r.status == RedemptionStatus.pending and bal.earned - bal.spent - bal.held < 0:
        flags.append("Points were removed after this request — they no longer have enough")

    return RedemptionReview(
        **_admin_row(r).model_dump(),
        evidence=Evidence(balance=bal, stats=stats, manual_points=int(manual), other_redemptions=others, flags=flags),
    )


def decide(db: Session, admin: User, redemption_id: int, approve: bool, note: str) -> RedemptionAdmin:
    r = db.execute(select(Redemption).where(Redemption.id == redemption_id).with_for_update()).scalar_one_or_none()
    if not r:
        raise not_found("Request")
    if r.user_id == admin.id:
        raise forbidden("Another admin has to review your own request")
    if r.status != RedemptionStatus.pending:
        raise conflict("not_pending", f"This request is already {r.status.value}")
    if approve:
        # Points can be removed after a request was made; never approve into a negative balance.
        bal = balance(db, r.user_id)
        if bal.earned - bal.spent - bal.held < 0:
            raise conflict("insufficient_points", "The member no longer has enough points for this request")
        r.status = RedemptionStatus.approved
    else:
        r.status = RedemptionStatus.rejected
        _release_stock(db, r.reward_id)
    r.admin_note = note.strip()
    r.decided_by_id = admin.id
    r.decided_at = utcnow()
    db.commit()
    db.refresh(r)
    return _admin_row(r)


def fulfil(db: Session, admin: User, redemption_id: int) -> RedemptionAdmin:
    r = db.execute(select(Redemption).where(Redemption.id == redemption_id).with_for_update()).scalar_one_or_none()
    if not r:
        raise not_found("Request")
    if r.status != RedemptionStatus.approved:
        raise conflict("not_approved", "Only approved requests can be marked as handed over")
    r.status = RedemptionStatus.fulfilled
    r.fulfilled_at = utcnow()
    if not r.decided_by_id:
        r.decided_by_id = admin.id
    db.commit()
    db.refresh(r)
    return _admin_row(r)
