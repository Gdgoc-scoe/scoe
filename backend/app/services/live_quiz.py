"""The live quiz: one shared clock, and every player goes through the questions at their own pace.

Nothing advances the quiz: it opens and closes by the time since the host started it.
"""

import json
from datetime import datetime, timedelta

from app.models.live_room import LiveRoom, RoomPhase, RoomSubphase
from app.schemas.live_room import QuizConfig, QuizState

LEAD_SECONDS = 4


def started(room: LiveRoom) -> bool:
    return room.phase == RoomPhase.quiz and room.subphase == RoomSubphase.writing and room.phase_started_at is not None


def limit_seconds(quiz: QuizConfig) -> int:
    return len(quiz.questions) * quiz.question_seconds


def seconds_in(room: LiveRoom, now: datetime) -> float:
    """Since the first question opened. Negative during the lead-in."""
    assert room.phase_started_at is not None
    return (now - room.phase_started_at).total_seconds() - LEAD_SECONDS


def running(room: LiveRoom, quiz: QuizConfig, now: datetime) -> bool:
    return started(room) and seconds_in(room, now) < limit_seconds(quiz)


def read_answers(content: str | None) -> list[int]:
    """Stored as {"answers": [option, ...]}, in question order."""
    return json.loads(content or "{}").get("answers", [])


def score(quiz: QuizConfig, answers: list[int], used: float) -> int:
    """Points for right answers. Finishing adds the speed bonus: the less time used the bigger, and
    in proportion to right answers, so racing through with guesses does not pay."""
    right = sum(a == q.correct for a, q in zip(answers, quiz.questions))
    points = right * quiz.points_per_question
    if len(answers) == len(quiz.questions):
        saved = max(0.0, 1 - used / limit_seconds(quiz))
        points += round(quiz.speed_bonus * saved * right / len(quiz.questions))
    return points


def max_score(quiz: QuizConfig) -> int:
    return len(quiz.questions) * quiz.points_per_question + quiz.speed_bonus


def state(room: LiveRoom, quiz: QuizConfig, answers: list[int], now: datetime) -> QuizState | None:
    if not started(room):
        return None
    assert room.phase_started_at is not None
    opens = room.phase_started_at + timedelta(seconds=LEAD_SECONDS)
    total, index = len(quiz.questions), len(answers)
    if now < opens:
        stage = "ready"
    elif not running(room, quiz, now):
        stage = "done"
    else:
        stage = "question" if index < total else "finished"
    q = quiz.questions[index] if stage == "question" else None
    return QuizState(
        stage=stage,
        index=index,
        total=total,
        ends_at=opens if stage == "ready" else opens + timedelta(seconds=limit_seconds(quiz)),
        prompt=q.prompt if q else "",
        options=q.options if q else [],
        results=[a == q.correct for a, q in zip(answers, quiz.questions)],
    )
