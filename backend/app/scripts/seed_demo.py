"""LOCAL DEVELOPMENT ONLY — adds a clearly labelled demo event and Arena activities so you can
try the full participant journey before real events exist. Never run this against production.

    python -m app.scripts.seed_demo

Remove with:  python -m app.scripts.seed_demo --remove"""

import sys
from datetime import timedelta

from sqlalchemy import select

from app.core.config import get_settings
from app.core.database import session_factory, utcnow
from app.models import Activity, ActivityKind, Event, Option, Question, Redemption, Reward

SLUG = "demo-arena-event"

QUESTIONS = [
    ("Which HTML element is used for the largest heading?", ["<h1>", "<h6>", "<head>", "<title>"], 0),
    ("What does CSS stand for?", ["Cascading Style Sheets", "Computer Style Sheets", "Creative Style System", "Colourful Style Sheets"], 0),
    ("Which command creates a new Git branch and switches to it?", ["git checkout -b name", "git branch -d name", "git merge name", "git push name"], 0),
    ("Which HTTP status code means 'Not Found'?", ["404", "200", "500", "301"], 0),
]


DEMO_REWARDS = [
    ("demo-sticker-pack", "[Demo] Sticker Pack", "Demo prize for local testing — not a real offer.", 3, 20, "sticker"),
    ("demo-coffee-mug", "[Demo] Coffee Mug", "Demo prize for local testing — not a real offer.", 5, 5, "mug"),
    ("demo-t-shirt", "[Demo] T-shirt", "Demo prize for local testing — not a real offer.", 8, 0, "shirt"),
    ("demo-event-pass", "[Demo] Priority Pass", "Demo prize for local testing — not a real offer.", 50, None, "ticket"),
]


def _add_demo_rewards(db) -> None:
    """Demo prizes so the Rewards shop can be tried locally (clearly labelled, dev only)."""
    for i, (slug, title, desc, cost, stock, icon) in enumerate(DEMO_REWARDS):
        if not db.scalar(select(Reward.id).where(Reward.slug == slug)):
            db.add(Reward(slug=slug, title=title, description=desc, cost=cost, stock=stock, icon=icon, is_active=True, sort=i, per_user_limit=1))


def main() -> None:
    if get_settings().environment == "production":
        sys.exit("Refusing to seed demo data in production.")
    db = session_factory()()
    try:
        ev = db.scalar(select(Event).where(Event.slug == SLUG))
        if "--remove" in sys.argv:
            if ev:
                for a in db.scalars(select(Activity).where(Activity.event_id == ev.id)):
                    db.delete(a)
                db.delete(ev)
                db.commit()
            demo_rewards = list(db.scalars(select(Reward).where(Reward.slug.like("demo-%"))))
            for r in demo_rewards:
                for red in db.scalars(select(Redemption).where(Redemption.reward_id == r.id)):
                    db.delete(red)
                db.delete(r)
            db.commit()
            print("Demo data removed.")
            return
        if ev:
            _add_demo_rewards(db)
            db.commit()
            print("Demo event already present; demo rewards ensured.")
            return
        now = utcnow()
        ev = Event(
            slug=SLUG, title="[Demo] Arena Practice Session", category="workshop",
            summary="Demo data for local development — not a real chapter event.",
            description="This event exists only so developers can try registration, quizzes and leaderboards locally.",
            format="online", starts_at=now - timedelta(hours=1), ends_at=now + timedelta(days=30),
            registration_mode="internal", registration_open=True, is_published=True,
        )
        db.add(ev)
        db.flush()
        quiz = Activity(
            event_id=ev.id, slug="demo-web-basics-quiz", title="[Demo] Web Basics Quiz", kind=ActivityKind.quiz,
            summary="Four warm-up questions to try the quiz engine.",
            instructions="Answer each question, then submit. You have 3 minutes once you start.",
            rules=["One attempt", "Answers are saved as you go", "Score is calculated on the server"],
            is_active=True, time_limit_seconds=180, max_attempts=1, ends_at=now + timedelta(days=30),
        )
        for i, (prompt, opts, correct) in enumerate(QUESTIONS):
            quiz.questions.append(Question(prompt=prompt, sort=i, points=1,
                                           options=[Option(text=t, is_correct=j == correct, sort=j) for j, t in enumerate(opts)]))
        challenge = Activity(
            event_id=ev.id, slug="demo-prompt-challenge", title="[Demo] Prompt Challenge", kind=ActivityKind.submission,
            summary="Write a prompt; an organiser scores it.",
            instructions="Write a prompt that gets an AI assistant to explain recursion to a 10-year-old. Paste your prompt below.",
            rules=["One submission", "Scored out of 10 by organisers"], is_active=True, max_points=10,
            ends_at=now + timedelta(days=30),
        )
        db.add_all([quiz, challenge])
        _add_demo_rewards(db)
        db.commit()
        print("Demo event, activities and rewards created.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
