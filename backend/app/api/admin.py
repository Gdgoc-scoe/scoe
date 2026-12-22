"""Organiser/admin API. Organisers manage content, events and the Arena; only admins change roles."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Query, UploadFile
from fastapi.responses import Response
from sqlalchemy import func, or_, select
from sqlalchemy.orm import selectinload

from app.core.deps import DB, Admin, Organizer
from app.core.errors import bad_request, conflict, not_found
from app.models.arena import Activity, Question, Submission, SubmissionStatus
from app.models.content import Announcement, Resource, SocialLink, Stat
from app.models.event import Event, EventImage, Registration
from app.models.live_room import LiveRoom
from app.models.rewards import Redemption, RedemptionStatus
from app.models.scoring import Achievement
from app.models.user import Role, User
from app.schemas.arena import ActivityAdmin, ActivityIn, EvaluationIn, PublishResultsOut, QuestionIn, SubmissionAdmin
from app.schemas.common import Message, Page
from app.schemas.content import (
    AchievementIn, AchievementOut, AnnouncementIn, AnnouncementOut, ResourceIn, ResourceOut, Settings,
    SocialLinkIn, SocialLinkOut, StatIn, StatOut,
)
from app.schemas.cleanup import DeleteImpact, Deleted
from app.schemas.event import EventAdmin, EventIn, ImageIn, Registrant
from app.schemas.leaderboard import ProfileStats
from app.schemas.live_room import (
    ArenaTheme, LiveRoomAdmin, LiveRoomCreate, LiveRoomUpdate, LiveSubmissionAdmin, PhaseUpdate, ScoreImportOut,
    ScoreIn,
)
from app.schemas.user import AdminUserRow, RoleUpdate
from app.services import (
    arena_service, cleanup_service, content_service, event_service, live_room_service, live_testrun, scoring_service, storage, test_users,
)

router = APIRouter(prefix="/admin", tags=["admin"])


# ---- uploads --------------------------------------------------------------------------


@router.post("/uploads", response_model=dict)
async def upload(
    file: UploadFile,
    _: Organizer,
    folder: Annotated[str, Query(pattern="^(banners|gallery|resources|live)$")] = "banners",
) -> dict:
    return {"url": storage.save_image(await file.read(), folder)}


# ---- events ---------------------------------------------------------------------------


@router.get("/events", response_model=list[EventAdmin])
def list_events(db: DB, _: Organizer) -> list[EventAdmin]:
    evs = db.scalars(select(Event).options(selectinload(Event.images)).order_by(Event.starts_at.desc())).all()
    return [event_service.to_admin(db, e) for e in evs]


@router.post("/events", response_model=EventAdmin, status_code=201)
def create_event(data: EventIn, db: DB, user: Organizer) -> EventAdmin:
    return event_service.to_admin(db, event_service.create(db, data, user))


@router.get("/events/{event_id}", response_model=EventAdmin)
def get_event(event_id: int, db: DB, _: Organizer) -> EventAdmin:
    ev = db.get(Event, event_id)
    if not ev:
        raise not_found("Event")
    return event_service.to_admin(db, ev)


@router.put("/events/{event_id}", response_model=EventAdmin)
def update_event(event_id: int, data: EventIn, db: DB, _: Organizer) -> EventAdmin:
    return event_service.to_admin(db, event_service.update(db, event_id, data))


@router.get("/events/{event_id}/delete-impact", response_model=DeleteImpact)
def event_delete_impact(event_id: int, db: DB, _: Admin) -> DeleteImpact:
    ev = db.get(Event, event_id)
    if not ev:
        raise not_found("Event")
    return cleanup_service.event_impact(db, ev)


@router.delete("/events/{event_id}", response_model=Deleted)
def delete_event(event_id: int, db: DB, _: Admin, force: bool = False) -> Deleted:
    """Delete an event. With registrations, submissions or points it needs ``force=true``, and then
    removes those too (including the event's Arena activities and the points earned from them)."""
    ev = db.get(Event, event_id)
    if not ev:
        raise not_found("Event")
    removed = cleanup_service.delete_event(db, ev, force)
    return Deleted(message="Event deleted", removed=removed)


@router.post("/events/{event_id}/images", response_model=EventAdmin)
def add_image(event_id: int, data: ImageIn, db: DB, _: Organizer) -> EventAdmin:
    if not data.url:
        raise bad_request("url_required", "Image URL is required")
    return event_service.to_admin(db, event_service.add_image(db, event_id, data.url, data.caption))


@router.delete("/events/{event_id}/images/{image_id}", response_model=EventAdmin)
def remove_image(event_id: int, image_id: int, db: DB, _: Organizer) -> EventAdmin:
    img = db.get(EventImage, image_id)
    if not img or img.event_id != event_id:
        raise not_found("Image")
    db.delete(img)
    db.commit()
    ev = db.get(Event, event_id)
    assert ev
    db.refresh(ev)
    return event_service.to_admin(db, ev)


@router.get("/events/{event_id}/registrations", response_model=list[Registrant])
def registrants(event_id: int, db: DB, _: Organizer) -> list[Registrant]:
    rows = db.execute(
        select(Registration, User).join(User, User.id == Registration.user_id).where(Registration.event_id == event_id).order_by(Registration.created_at)
    ).all()
    return [Registrant(user_id=str(u.id), username=u.username, name=u.name, email=u.email, registered_at=r.created_at) for r, u in rows]


# ---- arena ----------------------------------------------------------------------------


def _activity(db, activity_id: int) -> Activity:
    a = db.scalar(select(Activity).where(Activity.id == activity_id).options(selectinload(Activity.questions).selectinload(Question.options)))
    if not a:
        raise not_found("Activity")
    return a


@router.get("/activities", response_model=list[ActivityAdmin])
def list_activities(db: DB, _: Organizer, event_id: int | None = None) -> list[ActivityAdmin]:
    stmt = select(Activity).options(selectinload(Activity.questions).selectinload(Question.options)).order_by(Activity.id.desc())
    if event_id:
        stmt = stmt.where(Activity.event_id == event_id)
    return [arena_service.to_admin(db, a) for a in db.scalars(stmt)]


@router.post("/activities", response_model=ActivityAdmin, status_code=201)
def create_activity(data: ActivityIn, db: DB, _: Organizer) -> ActivityAdmin:
    return arena_service.to_admin(db, arena_service.create(db, data))


@router.get("/activities/{activity_id}", response_model=ActivityAdmin)
def get_activity(activity_id: int, db: DB, _: Organizer) -> ActivityAdmin:
    return arena_service.to_admin(db, _activity(db, activity_id))


@router.put("/activities/{activity_id}", response_model=ActivityAdmin)
def update_activity(activity_id: int, data: ActivityIn, db: DB, _: Organizer) -> ActivityAdmin:
    return arena_service.to_admin(db, arena_service.update(db, activity_id, data))


@router.put("/activities/{activity_id}/questions", response_model=ActivityAdmin)
def set_questions(activity_id: int, questions: list[QuestionIn], db: DB, _: Organizer) -> ActivityAdmin:
    if len(questions) > 100:
        raise bad_request("too_many", "A quiz can have at most 100 questions")
    return arena_service.to_admin(db, arena_service.replace_questions(db, activity_id, questions))


@router.post("/activities/{activity_id}/publish-results", response_model=PublishResultsOut)
def publish(activity_id: int, db: DB, user: Organizer) -> PublishResultsOut:
    pending = db.scalar(
        select(func.count()).select_from(Submission).where(Submission.activity_id == activity_id, Submission.status == SubmissionStatus.submitted)
    )
    if pending:
        raise conflict("pending_submissions", f"{pending} submission(s) still need a score")
    awarded, already = arena_service.publish_results(db, activity_id, user)
    return PublishResultsOut(awarded=awarded, already_awarded=already)


@router.get("/activities/{activity_id}/delete-impact", response_model=DeleteImpact)
def activity_delete_impact(activity_id: int, db: DB, _: Admin) -> DeleteImpact:
    return cleanup_service.activity_impact(db, _activity(db, activity_id))


@router.delete("/activities/{activity_id}", response_model=Deleted)
def delete_activity(activity_id: int, db: DB, _: Admin, force: bool = False) -> Deleted:
    """Delete an Arena activity. With submissions or points it needs ``force=true``, and then
    removes those too, so the leaderboard no longer counts them."""
    removed = cleanup_service.delete_activity(db, _activity(db, activity_id), force)
    return Deleted(message="Activity deleted", removed=removed)


@router.get("/submissions", response_model=list[SubmissionAdmin])
def submissions(db: DB, _: Organizer, activity_id: int | None = None, status: SubmissionStatus | None = None) -> list[SubmissionAdmin]:
    return arena_service.list_submissions(db, activity_id, status)


@router.post("/submissions/{submission_id}/evaluate", response_model=Message)
def evaluate(submission_id: int, data: EvaluationIn, db: DB, user: Organizer) -> Message:
    arena_service.evaluate(db, submission_id, data.score, data.feedback, user)
    return Message(message="Score saved")


# ---- participants -------------------------------------------------------------------------


@router.get("/users", response_model=Page[AdminUserRow])
def users(db: DB, _: Organizer, q: Annotated[str | None, Query(max_length=80)] = None, page: Annotated[int, Query(ge=1)] = 1) -> Page[AdminUserRow]:
    stmt = select(User)
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(or_(func.lower(User.email).like(like), User.username.like(like), func.lower(User.name).like(like)))
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.order_by(User.created_at.desc()).offset((page - 1) * 50).limit(50)).all()
    return Page(items=[AdminUserRow.model_validate(u) for u in rows], total=total, page=page, page_size=50)


@router.get("/users/{user_id}/stats", response_model=ProfileStats)
def user_stats(user_id: uuid.UUID, db: DB, _: Organizer) -> ProfileStats:
    u = db.get(User, user_id)
    if not u:
        raise not_found("User")
    return scoring_service.profile_stats(db, u)


@router.patch("/users/{user_id}", response_model=AdminUserRow)
def update_user(user_id: uuid.UUID, data: RoleUpdate, db: DB, actor: Admin) -> AdminUserRow:
    u = db.get(User, user_id)
    if not u:
        raise not_found("User")
    if u.id == actor.id and (data.role not in (None, Role.admin) or data.is_active is False):
        raise bad_request("self_lockout", "You can't remove your own admin access")
    if data.role is not None and data.role != u.role:
        u.role = data.role
        u.session_version += 1
    if data.is_active is not None:
        u.is_active = data.is_active
        if not data.is_active:
            u.session_version += 1
    db.commit()
    return AdminUserRow.model_validate(u)


# ---- achievements ----------------------------------------------------------------------------


@router.get("/achievements", response_model=list[AchievementOut])
def achievements(db: DB, _: Organizer) -> list[AchievementOut]:
    return [AchievementOut.model_validate(a) for a in db.scalars(select(Achievement).order_by(Achievement.id))]


@router.post("/achievements", response_model=AchievementOut, status_code=201)
def create_achievement(data: AchievementIn, db: DB, _: Organizer) -> AchievementOut:
    if db.scalar(select(Achievement.id).where(Achievement.code == data.code)):
        raise conflict("code_taken", "An achievement with this code already exists")
    a = Achievement(**data.model_dump(), is_automatic=False)
    db.add(a)
    db.commit()
    return AchievementOut.model_validate(a)


@router.post("/users/{user_id}/achievements/{code}", response_model=Message)
def award_achievement(user_id: uuid.UUID, code: str, db: DB, _: Organizer) -> Message:
    if not db.get(User, user_id):
        raise not_found("User")
    if not db.scalar(select(Achievement.id).where(Achievement.code == code)):
        raise not_found("Achievement")
    created = scoring_service.grant(db, user_id, code)
    db.commit()
    return Message(message="Achievement awarded" if created else "Already has this achievement")


@router.delete("/users/{user_id}/achievements/{code}", response_model=Message)
def revoke_achievement(user_id: uuid.UUID, code: str, db: DB, _: Organizer) -> Message:
    return Message(message="Achievement removed" if scoring_service.revoke(db, user_id, code) else "User didn't have it")


# ---- site content (stats, social, resources, announcements, settings) ----------------------------


def _crud(model, schema_in, schema_out, path: str, order):
    @router.get(f"/{path}", response_model=list[schema_out], name=f"list_{path}")
    def _list(db: DB, _: Organizer):
        return [schema_out.model_validate(r) for r in db.scalars(select(model).order_by(*order))]

    @router.post(f"/{path}", response_model=schema_out, status_code=201, name=f"create_{path}")
    def _create(data: schema_in, db: DB, _: Organizer):  # type: ignore[valid-type]
        row = model(**data.model_dump())
        db.add(row)
        db.commit()
        return schema_out.model_validate(row)

    @router.put(f"/{path}/{{row_id}}", response_model=schema_out, name=f"update_{path}")
    def _update(row_id: int, data: schema_in, db: DB, _: Organizer):  # type: ignore[valid-type]
        row = db.get(model, row_id)
        if not row:
            raise not_found()
        for k, v in data.model_dump().items():
            setattr(row, k, v)
        db.commit()
        return schema_out.model_validate(row)

    @router.delete(f"/{path}/{{row_id}}", response_model=Message, name=f"delete_{path}")
    def _delete(row_id: int, db: DB, _: Organizer):
        row = db.get(model, row_id)
        if not row:
            raise not_found()
        db.delete(row)
        db.commit()
        return Message(message="Deleted")


_crud(Stat, StatIn, StatOut, "stats", (Stat.sort, Stat.id))
_crud(SocialLink, SocialLinkIn, SocialLinkOut, "social-links", (SocialLink.sort, SocialLink.id))
_crud(Resource, ResourceIn, ResourceOut, "resources", (Resource.sort, Resource.id))
_crud(Announcement, AnnouncementIn, AnnouncementOut, "announcements", (Announcement.created_at.desc(),))


@router.get("/settings", response_model=Settings)
def get_settings_(db: DB, _: Organizer) -> Settings:
    return content_service.settings(db)


@router.put("/settings", response_model=Settings)
def put_settings(data: Settings, db: DB, _: Admin) -> Settings:
    return content_service.save_settings(db, data)


@router.get("/overview", response_model=dict)
def overview(db: DB, _: Organizer) -> dict:
    def count(model, *where):
        return db.scalar(select(func.count()).select_from(model).where(*where)) or 0

    return {
        "users": count(User),
        "events": count(Event),
        "published_events": count(Event, Event.is_published.is_(True)),
        "activities": count(Activity),
        "live_activities": count(Activity, Activity.is_active.is_(True)),
        "live_rooms": count(LiveRoom),
        "pending_submissions": count(Submission, Submission.status == SubmissionStatus.submitted),
        "registrations": count(Registration),
        "pending_redemptions": count(Redemption, Redemption.status == RedemptionStatus.pending),
    }


# ---- live arena rooms -------------------------------------------------------------


@router.get("/live/theme", response_model=ArenaTheme)
def get_live_theme(db: DB, _: Organizer) -> ArenaTheme:
    return live_room_service.get_theme(db)


@router.put("/live/theme", response_model=ArenaTheme)
def put_live_theme(data: ArenaTheme, db: DB, _: Organizer) -> ArenaTheme:
    return live_room_service.save_theme(db, data)


@router.get("/live/rooms", response_model=list[LiveRoomAdmin])
def live_rooms(db: DB, _: Organizer) -> list[LiveRoomAdmin]:
    return [live_room_service.to_admin(db, r) for r in live_room_service.list_rooms(db)]


@router.post("/live/rooms", response_model=LiveRoomAdmin, status_code=201)
def create_live_room(data: LiveRoomCreate, db: DB, _: Organizer) -> LiveRoomAdmin:
    return live_room_service.to_admin(db, live_room_service.create_room(db, data))


@router.patch("/live/rooms/{room_id}", response_model=LiveRoomAdmin)
def patch_live_room(room_id: int, data: LiveRoomUpdate, db: DB, _: Organizer) -> LiveRoomAdmin:
    return live_room_service.to_admin(db, live_room_service.update_room(db, room_id, data))


@router.post("/live/rooms/{room_id}/phase", response_model=LiveRoomAdmin)
def set_live_phase(room_id: int, data: PhaseUpdate, db: DB, _: Organizer) -> LiveRoomAdmin:
    return live_room_service.to_admin(db, live_room_service.set_phase(db, room_id, data))


@router.post("/live/rooms/{room_id}/score", response_model=LiveRoomAdmin)
def score_live(room_id: int, data: ScoreIn, db: DB, _: Organizer) -> LiveRoomAdmin:
    return live_room_service.to_admin(db, live_room_service.score_submission(db, room_id, data))


@router.get("/live/rooms/{room_id}/submissions", response_model=list[LiveSubmissionAdmin])
def live_submissions(
    room_id: int,
    db: DB,
    _: Organizer,
    round_key: Annotated[str | None, Query(max_length=40)] = None,
) -> list[LiveSubmissionAdmin]:
    return live_room_service.list_submissions(db, room_id, round_key)


@router.get("/live/rooms/{room_id}/submissions/zip")
def live_submissions_zip(
    room_id: int,
    db: DB,
    _: Organizer,
    round_key: Annotated[str | None, Query(max_length=40)] = None,
) -> Response:
    """Download all player uploads for a room (or one round) as a named ZIP for offline judging."""
    data, filename = live_room_service.build_submissions_zip(db, room_id, round_key)
    return Response(
        content=data,
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/live/rooms/{room_id}/scores/import", response_model=ScoreImportOut)
def import_live_scores(
    room_id: int,
    files: list[UploadFile],
    db: DB,
    _: Organizer,
    round_key: Annotated[str | None, Query(max_length=40)] = None,
) -> ScoreImportOut:
    """Graded ZIP, manifest.json, meta.json or image-grader files back in. Images inside a ZIP are ignored."""
    return live_room_service.import_scores(db, room_id, [(f.filename or "file", f.file) for f in files], round_key)


@router.post("/live/rooms/{room_id}/entries/remove", response_model=Message)
def remove_live_entries(
    room_id: int, db: DB, _: Organizer, round_key: Annotated[str | None, Query(max_length=40)] = None
) -> Message:
    """Every entry in the room, or with round_key only that image round's (once it has ended)."""
    if round_key:
        n = live_room_service.remove_round_entries(db, room_id, round_key)
    else:
        n = live_room_service.remove_entries(db, room_id)
    return Message(message=f"Removed {n} entr{'y' if n == 1 else 'ies'}")


@router.post("/live/rooms/{room_id}/scores/reset", response_model=Message)
def reset_live_scores(
    room_id: int, db: DB, _: Organizer, round_key: Annotated[str, Query(max_length=40)]
) -> Message:
    n = live_room_service.reset_scores(db, room_id, round_key)
    return Message(message=f"Cleared {n} score{'' if n == 1 else 's'}")


@router.post("/live/rooms/{room_id}/scores/reset-all", response_model=Message)
def reset_live_room(room_id: int, db: DB, _: Organizer) -> Message:
    n = live_room_service.reset_room(db, room_id)
    return Message(message=f"Scores reset for {n} player{'' if n == 1 else 's'}")


@router.delete("/leaderboard", response_model=Message)
def clear_leaderboard(
    db: DB, _: Admin, event: Annotated[str | None, Query(max_length=200)] = None
) -> Message:
    """Admins only: wipe leaderboard points (everything, or one event's)."""
    n = scoring_service.clear_points(db, event)
    return Message(message=f"Removed {n} point entr{'y' if n == 1 else 'ies'}")


@router.delete("/live/rooms/{room_id}", response_model=Message)
def delete_live_room(room_id: int, db: DB, _: Organizer) -> Message:
    live_room_service.delete_room(db, room_id)
    return Message(message="Room deleted")


@router.get("/live/test-users", response_model=list[dict])
def list_live_test_users(db: DB, _: Organizer) -> list[dict]:
    return test_users.list_test_users(db)


@router.post("/live/rooms/{room_id}/activate-test-users", response_model=dict)
def activate_live_test_users(room_id: int, db: DB, _: Organizer) -> dict:
    """Create/reset the 5 Indian-named test players and join them into this room (dev/test only)."""
    return test_users.activate_and_join(db, room_id)

# ---- self-playing test run, for filming ----


@router.post("/live/testrun", response_model=dict)
def create_testrun(db: DB, user: Organizer, data: dict | None = None) -> dict:
    """A room with twelve bot players. Replaces any earlier test run (and its points).
    `references`: uploaded picture URLs for the two image rounds."""
    refs = [str(u) for u in (data or {}).get("references", []) if isinstance(u, str) and u.startswith(("/media/", "http"))][:2]
    room = live_testrun.create(db, user, refs)
    return {"room_id": room.id, "code": room.code}


@router.post("/live/testrun/{room_id}/play", response_model=Message)
def play_testrun(room_id: int, db: DB, _: Organizer) -> Message:
    room = db.get(LiveRoom, room_id)
    if not room or room.title != live_testrun.TITLE:
        raise not_found("Test run")
    live_testrun.play(room_id)
    return Message(message="Playing")
