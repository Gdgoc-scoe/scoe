"""Seed the content that comes from official chapter sources. Safe to run more than once.

    python -m app.scripts.seed

Seeds: automatic achievements, homepage stats (playbook facts), official social links,
public Google learning resources, and the playbook's proposed 2026–27 calendar
(published, marked "Proposed" — flip `is_tentative` off in the admin when confirmed).
Nothing here is invented: no attendance figures, no fake past events."""

from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.core.database import session_factory
from app.models import Achievement, Event, Resource, SiteSetting, SocialLink, Stat
from app.services.scoring_service import AUTOMATIC

IST = timezone(timedelta(hours=5, minutes=30))

STATS = [
    ("30", "Core Team Members"),
    ("3", "Organisers"),
    ("4", "Domains"),
    ("100%", "Free Events"),
    ("90", "Days Between Major Events"),
    ("Every", "Branch & Year Welcome"),
]

SOCIAL = [
    ("whatsapp", "@whatsapp", "https://chat.whatsapp.com/LDQshr8AOh2HWbIWwjjJj9", "Join our WhatsApp community for quick updates."),
    ("linkedin", "@gdg-scoe", "https://www.linkedin.com/company/gdg-scoe", "Connect with alumni, professionals & partners."),
    ("instagram", "@gdgoc.scoe", "https://www.instagram.com/gdgoc.scoe", "Follow event highlights, stories & reels."),
    ("discord", "@discord", "https://discord.gg/gXqV2ZJvK", "Chat, ask questions and build with peers."),
]

RESOURCES = [
    ("Google Data Analytics", "learning", "Google Career Certificates", "Beginner",
     "Clean, analyse and visualise data with spreadsheets, SQL, R and Tableau.", "https://grow.google/certificates/data-analytics/", "certificates"),
    ("Google UX Design", "learning", "Google Career Certificates", "Beginner",
     "Research, wireframe, prototype and test user experiences end to end.", "https://grow.google/certificates/ux-design/", "certificates"),
    ("Google Cybersecurity", "learning", "Google Career Certificates", "Beginner",
     "Security fundamentals and the tools analysts use day to day.", "https://grow.google/certificates/cybersecurity/", "certificates"),
    ("Google AI Essentials", "learning", "Grow with Google", "Beginner",
     "Use generative AI tools responsibly and effectively.", "https://grow.google/ai-essentials/", "ai"),
    ("Machine Learning Crash Course", "learning", "Google for Developers", "Intermediate",
     "Google's fast-paced introduction to machine learning.", "https://developers.google.com/machine-learning/crash-course", "ai"),
    ("Google Cloud Skills Boost", "learning", "Google Cloud", "All levels",
     "Hands-on labs, courses and skill badges across Google Cloud.", "https://www.cloudskillsboost.google/", "cloud"),
    ("Android Basics with Compose", "learning", "Android", "Beginner",
     "Build your first Android apps with Kotlin and Jetpack Compose.", "https://developer.android.com/courses/android-basics-compose/course", "android-web"),
    ("Google Codelabs", "documentation", "Google for Developers", "All levels",
     "Short guided tutorials across Firebase, Flutter, Android, Web, Cloud and AI.", "https://codelabs.developers.google.com/", "android-web"),
]

# Playbook p19 — marked there as "PROPOSED · NOT YET CONFIRMED".
CALENDAR = [
    ("chapter-kickoff-2026", "Chapter Kickoff 2026–27", "meetup", (2026, 11, 28),
     "Opening session for the 2026–27 chapter year — meet the team and see what's planned."),
    ("hands-on-workshop-2027", "Hands-on Workshop", "workshop", (2027, 2, 20),
     "A practical, build-along workshop on Google technologies. Topic to be announced."),
    ("buildathon-2027", "Buildathon", "hackathon", (2027, 5, 22),
     "Teams turn ideas into working prototypes and demo them at the end of the day."),
    ("developer-conference-2027", "Developer Conference", "talk", (2027, 8, 20),
     "Talks and expert sessions connecting SCOE students with the wider developer community."),
    ("annual-showcase-2027", "Annual Showcase", "showcase", (2027, 11, 18),
     "The year's projects, people and progress — on stage in one place."),
]


def run() -> None:
    db = session_factory()()
    try:
        for code, (name, desc, icon, color) in AUTOMATIC.items():
            if not db.scalar(select(Achievement).where(Achievement.code == code)):
                db.add(Achievement(code=code, name=name, description=desc, icon=icon, color=color, is_automatic=True))
        if not db.scalar(select(Stat.id).limit(1)):
            db.add_all(Stat(value=v, label=l, sort=i) for i, (v, l) in enumerate(STATS))
        if not db.scalar(select(SocialLink.id).limit(1)):
            db.add_all(SocialLink(platform=p, handle=h, url=u, description=d, sort=i) for i, (p, h, u, d) in enumerate(SOCIAL))
        if not db.scalar(select(Resource.id).limit(1)):
            db.add_all(
                Resource(title=t, kind=k, provider=p, level=lv, description=d, url=u, tags=tg, sort=i)
                for i, (t, k, p, lv, d, u, tg) in enumerate(RESOURCES)
            )
        if not db.get(SiteSetting, "campus"):
            db.add(SiteSetting(key="campus", value="Sinhgad College of Engineering, Vadgaon, Pune"))
        for slug, title, cat, (y, m, d), summary in CALENDAR:
            if db.scalar(select(Event.id).where(Event.slug == slug)):
                continue
            start = datetime(y, m, d, 10, 0, tzinfo=IST)
            db.add(Event(
                slug=slug, title=title, category=cat, summary=summary,
                description=f"{summary}\n\nThis date is on the chapter's proposed calendar and is not yet confirmed. "
                            "Topic, venue and registration details will be announced here and in the community.",
                format="offline", venue="Sinhgad College of Engineering, Vadgaon, Pune",
                starts_at=start, ends_at=start + timedelta(hours=6), is_tentative=True,
                registration_mode="internal", registration_open=False, is_published=True,
            ))
        db.commit()
        print("Seed complete.")
    finally:
        db.close()


if __name__ == "__main__":
    run()
