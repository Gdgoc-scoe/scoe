"""Arena: activities, the quiz engine and organiser-evaluated submissions.

Every score is computed here on the server. The client only ever sends which option it
picked; correct answers never leave the server until answers may be revealed."""

from datetime import datetime, timedelta

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.database import utcnow
from app.core.errors import AppError, bad_request, conflict, forbidden, not_found
from app.models.arena import Activity, ActivityKind, Option, Question, Submission, SubmissionStatus
from app.models.event import Event, Registration
from app.models.user import User
from app.schemas.arena import (
    ActivityAdmin,
    ActivityCard,
    ActivityDetail,
    ActivityIn,
    AttemptResult,
    MyAttempt,
    OptionPublic,
    QuestionAdmin,
    QuestionIn,
    QuestionPublic,
    QuestionReview,
    QuizSession,
    RankingRow,
    SubmissionAdmin,
)

GRACE = timedelta(seconds=5)  # network latency allowance at the deadline


# ---- read models ------------------------------------------------------------


def to_card(a: Activity, ev: Event | None = None, now: datetime | None = None) -> ActivityCard:
    return ActivityCard(
        id=a.id,
        slug=a.slug,
        title=a.title,
        kind=a.kind,
        summary=a.summary,
        event_id=a.event_id,
        event_slug=ev.slug if ev else None,
        event_title=ev.title if ev else None,
        starts_at=a.starts_at,
        ends_at=a.ends_at,
        state=a.window_state(now),
        time_limit_seconds=a.time_limit_seconds,
        question_count=len(a.questions) if a.kind == ActivityKind.quiz else 0,
        results_published=a.results_published,
    )


def _visible_stmt():
    """Public activities: switched on, or finished. Event (if any) must be published."""
    now = utcnow()
    return (
        select(Activity, Event)
        .outerjoin(Event, Activity.event_id == Event.id)
        .where(or_(Activity.event_id.is_(None), Event.is_published.is_(True)))
        .where(or_(Activity.is_active.is_(True), Activity.ends_at < now))
        .options(selectinload(Activity.questions))
    )


def list_public(db: Session, event_slug: str | None = None) -> list[ActivityCard]:
    stmt = _visible_stmt()
    if event_slug:
        stmt = stmt.where(Event.slug == event_slug)
    now = utcnow()
    rows = db.execute(stmt.order_by(Activity.starts_at.desc().nullslast(), Activity.id.desc()).limit(300)).all()
    return [to_card(a, ev, now) for a, ev in rows]


def get_visible(db: Session, slug: str) -> tuple[Activity, Event | None]:
    row = db.execute(_visible_stmt().where(Activity.slug == slug)).first()
    if not row:
        raise not_found("Activity")
    return row[0], row[1]


def _attempts(db: Session, a: Activity, user: User) -> list[Submission]:
    subs = db.scalars(
        select(Submission).where(Submission.activity_id == a.id, Submission.user_id == user.id).order_by(Submission.attempt_no)
    ).all()
    for s in subs:
        _finalize_if_expired(db, s, a)
    return list(subs)


def _blocked_reason(db: Session, a: Activity, user: User | None, attempts: list[Submission]) -> str | None:
    if a.kind == ActivityKind.external:
        return None
    state = a.window_state()
    if state == "scheduled":
        return "This activity hasn't started yet"
    if state == "ended":
        return "This activity has ended"
    if state == "inactive":
        return "This activity isn't open right now"
    if user is None:
        return "Sign in to take part"
    if a.requires_registration and a.event_id:
        reg = db.scalar(select(Registration.id).where(Registration.event_id == a.event_id, Registration.user_id == user.id))
        if not reg:
            return "Register for the event to take part"
    if a.kind == ActivityKind.quiz and not a.questions:
        return "This quiz has no questions yet"
    in_progress = any(s.status == SubmissionStatus.in_progress for s in attempts)
    if not in_progress and len(attempts) >= a.max_attempts:
        return "You've used all your attempts"
    return None


def detail(db: Session, slug: str, user: User | None) -> ActivityDetail:
    a, ev = get_visible(db, slug)
    attempts = _attempts(db, a, user) if user else []
    reason = _blocked_reason(db, a, user, attempts)
    return ActivityDetail(
        **to_card(a, ev).model_dump(),
        instructions=a.instructions,
        rules=list(a.rules or []),
        external_url=a.external_url,
        max_attempts=a.max_attempts,
        max_points=a.max_points,
        requires_registration=a.requires_registration,
        attempts=[
            MyAttempt(
                submission_id=s.id,
                status=s.status,
                score=s.score if (s.status == SubmissionStatus.evaluated and (a.kind == ActivityKind.quiz or a.results_published)) else None,
                max_score=s.max_score,
                attempt_no=s.attempt_no,
                submitted_at=s.submitted_at,
                deadline_at=s.deadline_at,
                feedback=s.feedback if a.results_published else None,
            )
            for s in attempts
        ],
        can_start=reason is None and a.kind != ActivityKind.external,
        blocked_reason=reason,
    )


# ---- quiz engine --------------------------------------------------------------


def _quiz_max(a: Activity) -> int:
    return sum(q.points for q in a.questions)


def _grade(a: Activity, answers: dict) -> int:
    score = 0
    for q in a.questions:
        chosen = answers.get(str(q.id))
        if chosen is not None and any(o.id == chosen and o.is_correct for o in q.options):
            score += q.points
    return score


def _session(a: Activity, s: Submission) -> QuizSession:
    return QuizSession(
        submission_id=s.id,
        activity_id=a.id,
        deadline_at=s.deadline_at,
        server_now=utcnow(),
        questions=[
            QuestionPublic(id=q.id, prompt=q.prompt, points=q.points, options=[OptionPublic(id=o.id, text=o.text) for o in q.options])
            for q in a.questions
        ],
        answers={k: int(v) for k, v in (s.answers or {}).items()},
    )


def _load_quiz(db: Session, activity_id: int) -> Activity:
    a = db.scalar(
        select(Activity).where(Activity.id == activity_id).options(selectinload(Activity.questions).selectinload(Question.options))
    )
    if not a:
        raise not_found("Activity")
    return a


def _evaluate(db: Session, s: Submission, a: Activity, when: datetime) -> None:
    from app.services import scoring_service

    s.score = _grade(a, s.answers or {})
    s.max_score = _quiz_max(a)
    s.status = SubmissionStatus.evaluated
    s.submitted_at = when
    s.evaluated_at = utcnow()
    db.flush()
    scoring_service.award(
        db,
        user_id=s.user_id,
        points=s.score,
        reason=f"Quiz: {a.title}",
        source_key=f"activity:{a.id}:user:{s.user_id}",
        event_id=a.event_id,
        activity_id=a.id,
    )
    scoring_service.check_submission_achievements(db, s.user_id, s)


def _finalize_if_expired(db: Session, s: Submission, a: Activity) -> None:
    """A quiz left open past its deadline is graded on the answers saved before the deadline."""
    if s.status != SubmissionStatus.in_progress or a.kind != ActivityKind.quiz:
        return
    deadline = s.deadline_at or a.ends_at
    if deadline and utcnow() > deadline + GRACE:
        a = _load_quiz(db, a.id)
        _evaluate(db, s, a, deadline)
        db.commit()


def start_quiz(db: Session, slug: str, user: User) -> QuizSession:
    a0, _ = get_visible(db, slug)
    if a0.kind != ActivityKind.quiz:
        raise bad_request("not_a_quiz", "This activity is not a quiz")
    a = _load_quiz(db, a0.id)
    attempts = _attempts(db, a, user)
    open_attempt = next((s for s in attempts if s.status == SubmissionStatus.in_progress), None)
    if open_attempt:
        return _session(a, open_attempt)  # resume (e.g. after a refresh) — the deadline doesn't reset
    reason = _blocked_reason(db, a, user, attempts)
    if reason:
        raise AppError(403, "cannot_start", reason)
    now = utcnow()
    deadline = now + timedelta(seconds=a.time_limit_seconds) if a.time_limit_seconds else None
    if a.ends_at and (deadline is None or a.ends_at < deadline):
        deadline = a.ends_at
    s = Submission(user_id=user.id, activity_id=a.id, attempt_no=len(attempts) + 1, started_at=now, deadline_at=deadline, answers={})
    db.add(s)
    db.commit()
    db.refresh(s)
    return _session(a, s)


def _own_submission(db: Session, submission_id: int, user: User) -> Submission:
    s = db.get(Submission, submission_id)
    if not s or s.user_id != user.id:
        raise not_found("Attempt")
    return s


def _clean_answers(a: Activity, answers: dict[str, int]) -> dict[str, int]:
    valid = {str(q.id): {o.id for o in q.options} for q in a.questions}
    out: dict[str, int] = {}
    for qid, oid in answers.items():
        if qid not in valid or oid not in valid[qid]:
            raise bad_request("invalid_answer", "One of the answers doesn't belong to this quiz")
        out[qid] = oid
    return out


def save_answers(db: Session, submission_id: int, user: User, answers: dict[str, int]) -> QuizSession:
    s = _own_submission(db, submission_id, user)
    a = _load_quiz(db, s.activity_id)
    if s.status != SubmissionStatus.in_progress:
        raise conflict("already_submitted", "This attempt has already been submitted")
    if s.deadline_at and utcnow() > s.deadline_at + GRACE:
        _finalize_if_expired(db, s, a)
        raise conflict("time_up", "Time is up — your saved answers were submitted")
    s.answers = {**(s.answers or {}), **_clean_answers(a, answers)}
    db.commit()
    return _session(a, s)


def submit_quiz(db: Session, submission_id: int, user: User, answers: dict[str, int]) -> AttemptResult:
    s = _own_submission(db, submission_id, user)
    a = _load_quiz(db, s.activity_id)
    if s.status != SubmissionStatus.in_progress:
        raise conflict("already_submitted", "This attempt has already been submitted")
    now = utcnow()
    late = bool(s.deadline_at and now > s.deadline_at + GRACE)
    if not late and answers:
        s.answers = {**(s.answers or {}), **_clean_answers(a, answers)}
    _evaluate(db, s, a, min(now, s.deadline_at) if s.deadline_at else now)
    db.commit()
    return result(db, s.id, user)


def _reveal(a: Activity) -> bool:
    return a.results_published or bool(a.ends_at and utcnow() > a.ends_at)


def result(db: Session, submission_id: int, user: User) -> AttemptResult:
    from app.services import scoring_service

    s = _own_submission(db, submission_id, user)
    a = _load_quiz(db, s.activity_id)
    _finalize_if_expired(db, s, a)
    show_score = s.status == SubmissionStatus.evaluated and (a.kind == ActivityKind.quiz or a.results_published)
    review = None
    if a.kind == ActivityKind.quiz and s.status == SubmissionStatus.evaluated and _reveal(a):
        review = [
            QuestionReview(
                id=q.id,
                prompt=q.prompt,
                explanation=q.explanation,
                points=q.points,
                chosen_option_id=(s.answers or {}).get(str(q.id)),
                correct_option_ids=[o.id for o in q.options if o.is_correct],
                options=[OptionPublic(id=o.id, text=o.text) for o in q.options],
            )
            for q in a.questions
        ]
    rank = None
    if show_score:
        rows = rankings(db, a.slug, public=False)
        rank = next((r.rank for r in rows if r.user_id == str(user.id)), None)
    return AttemptResult(
        submission_id=s.id,
        status=s.status,
        score=s.score if show_score else None,
        max_score=s.max_score,
        points_awarded=scoring_service.points_for(db, f"activity:{a.id}:user:{user.id}"),
        rank=rank,
        review=review,
        feedback=s.feedback if a.results_published else None,
    )


def submit_text(db: Session, slug: str, user: User, content: str, link_url: str | None) -> AttemptResult:
    a, _ = get_visible(db, slug)
    if a.kind != ActivityKind.submission:
        raise bad_request("not_a_submission", "This activity doesn't take written submissions")
    attempts = _attempts(db, a, user)
    reason = _blocked_reason(db, a, user, attempts)
    if reason:
        raise AppError(403, "cannot_submit", reason)
    s = Submission(
        user_id=user.id,
        activity_id=a.id,
        attempt_no=len(attempts) + 1,
        status=SubmissionStatus.submitted,
        content=content,
        link_url=link_url,
        submitted_at=utcnow(),
        max_score=a.max_points,
    )
    db.add(s)
    db.commit()
    from app.services import scoring_service

    scoring_service.check_submission_achievements(db, user.id, s)
    return result(db, s.id, user)


def rankings(db: Session, slug: str, public: bool = True) -> list[RankingRow]:
    a = db.scalar(select(Activity).where(Activity.slug == slug))
    if not a:
        raise not_found("Activity")
    if public:
        get_visible(db, slug)
        if a.kind == ActivityKind.submission and not a.results_published:
            return []
    subs = db.execute(
        select(Submission, User)
        .join(User, User.id == Submission.user_id)
        .where(Submission.activity_id == a.id, Submission.status == SubmissionStatus.evaluated, User.is_active.is_(True))
    ).all()
    best: dict[str, tuple[Submission, User]] = {}
    for s, u in subs:
        k = str(u.id)
        cur = best.get(k)
        if cur is None or (s.score or 0) > (cur[0].score or 0):
            best[k] = (s, u)

    def duration(s: Submission) -> int | None:
        if s.submitted_at and a.kind == ActivityKind.quiz:
            return int((s.submitted_at - s.started_at).total_seconds())
        return None

    ordered = sorted(best.values(), key=lambda t: (-(t[0].score or 0), duration(t[0]) or 0, t[0].submitted_at or utcnow()))
    rows: list[RankingRow] = []
    prev: tuple | None = None
    rank = 0
    for i, (s, u) in enumerate(ordered, start=1):
        key = (s.score, duration(s))
        if key != prev:
            rank = i
            prev = key
        rows.append(
            RankingRow(rank=rank, user_id=str(u.id), username=u.username, name=u.name, avatar_url=u.avatar_url,
                       score=s.score or 0, max_score=s.max_score, duration_seconds=duration(s))
        )
    return rows


# ---- admin --------------------------------------------------------------------


def to_admin(db: Session, a: Activity) -> ActivityAdmin:
    counts = dict(
        db.execute(select(Submission.status, func.count()).where(Submission.activity_id == a.id).group_by(Submission.status)).all()
    )
    return ActivityAdmin(
        id=a.id, slug=a.slug, title=a.title, kind=a.kind, event_id=a.event_id, summary=a.summary,
        instructions=a.instructions, rules=list(a.rules or []), external_url=a.external_url,
        starts_at=a.starts_at, ends_at=a.ends_at, is_active=a.is_active, time_limit_seconds=a.time_limit_seconds,
        max_attempts=a.max_attempts, max_points=a.max_points, requires_registration=a.requires_registration,
        state=a.window_state(), results_published=a.results_published,
        questions=[
            QuestionAdmin(id=q.id, prompt=q.prompt, explanation=q.explanation, points=q.points,
                          options=[{"id": o.id, "text": o.text, "is_correct": o.is_correct} for o in q.options])
            for q in a.questions
        ],
        submission_count=sum(counts.values()),
        pending_count=counts.get(SubmissionStatus.submitted, 0),
    )


def _apply(a: Activity, data: ActivityIn) -> None:
    for k, v in data.model_dump().items():
        setattr(a, k, v)


def create(db: Session, data: ActivityIn) -> Activity:
    if data.event_id and not db.get(Event, data.event_id):
        raise bad_request("event_missing", "That event doesn't exist")
    if db.scalar(select(Activity.id).where(Activity.slug == data.slug)):
        raise conflict("slug_taken", "Another activity already uses that slug")
    a = Activity()
    _apply(a, data)
    db.add(a)
    db.commit()
    return _load_quiz(db, a.id)


def update(db: Session, activity_id: int, data: ActivityIn) -> Activity:
    a = _load_quiz(db, activity_id)
    if data.event_id and not db.get(Event, data.event_id):
        raise bad_request("event_missing", "That event doesn't exist")
    if db.scalar(select(Activity.id).where(Activity.slug == data.slug, Activity.id != activity_id)):
        raise conflict("slug_taken", "Another activity already uses that slug")
    if a.kind != data.kind and db.scalar(select(func.count()).select_from(Submission).where(Submission.activity_id == a.id)):
        raise conflict("has_submissions", "Can't change the type of an activity that already has submissions")
    _apply(a, data)
    db.commit()
    return _load_quiz(db, a.id)


def replace_questions(db: Session, activity_id: int, questions: list[QuestionIn]) -> Activity:
    a = _load_quiz(db, activity_id)
    if a.kind != ActivityKind.quiz:
        raise bad_request("not_a_quiz", "Only quizzes have questions")
    if db.scalar(select(func.count()).select_from(Submission).where(Submission.activity_id == a.id)):
        raise conflict("has_submissions", "This quiz already has attempts, so its questions are locked")
    a.questions.clear()
    db.flush()
    for i, q in enumerate(questions):
        a.questions.append(
            Question(prompt=q.prompt, explanation=q.explanation, points=q.points, sort=i,
                     options=[Option(text=o.text, is_correct=o.is_correct, sort=j) for j, o in enumerate(q.options)])
        )
    db.commit()
    return _load_quiz(db, a.id)


def list_submissions(db: Session, activity_id: int | None, status: SubmissionStatus | None) -> list[SubmissionAdmin]:
    stmt = (
        select(Submission, User, Activity)
        .join(User, User.id == Submission.user_id)
        .join(Activity, Activity.id == Submission.activity_id)
        .where(Submission.status != SubmissionStatus.in_progress, Activity.kind != ActivityKind.quiz)
        .order_by(Submission.submitted_at.desc())
        .limit(500)
    )
    if activity_id:
        stmt = stmt.where(Submission.activity_id == activity_id)
    if status:
        stmt = stmt.where(Submission.status == status)
    return [
        SubmissionAdmin(
            id=s.id, activity_id=a.id, activity_title=a.title, user_id=str(u.id), username=u.username, name=u.name,
            status=s.status, attempt_no=s.attempt_no, content=s.content, link_url=s.link_url, score=s.score,
            max_score=s.max_score, feedback=s.feedback, submitted_at=s.submitted_at,
        )
        for s, u, a in db.execute(stmt).all()
    ]


def evaluate(db: Session, submission_id: int, score: int, feedback: str | None, evaluator: User) -> Submission:
    s = db.get(Submission, submission_id)
    if not s:
        raise not_found("Submission")
    a = db.get(Activity, s.activity_id)
    assert a
    if a.kind != ActivityKind.submission:
        raise forbidden("Quiz attempts are scored automatically")
    if s.status == SubmissionStatus.in_progress:
        raise bad_request("not_submitted", "This attempt hasn't been submitted")
    if score > a.max_points:
        raise bad_request("score_too_high", f"Score can't exceed {a.max_points}")
    from app.services import scoring_service

    if a.results_published and scoring_service.points_for(db, f"activity:{a.id}:user:{s.user_id}"):
        raise conflict("already_published", "Results are published and points awarded; this score is locked")
    s.score = score
    s.max_score = a.max_points
    s.feedback = feedback
    s.status = SubmissionStatus.evaluated
    s.evaluated_by_id = evaluator.id
    s.evaluated_at = utcnow()
    db.commit()
    return s


def publish_results(db: Session, activity_id: int, actor: User) -> tuple[int, int]:
    """Award points for every evaluated submission (best attempt per user). Safe to call twice."""
    from app.services import scoring_service

    a = _load_quiz(db, activity_id)
    awarded = already = 0
    for row in rankings(db, a.slug, public=False):
        created = scoring_service.award(
            db, user_id=row.user_id, points=row.score, reason=f"{'Quiz' if a.kind == ActivityKind.quiz else 'Challenge'}: {a.title}",
            source_key=f"activity:{a.id}:user:{row.user_id}", event_id=a.event_id, activity_id=a.id, awarded_by=actor.id,
        )
        if created:
            awarded += 1
        else:
            already += 1
        if row.rank <= 3 and row.score > 0:
            scoring_service.grant(db, row.user_id, "podium")
    a.results_published = True
    db.commit()
    return awarded, already
