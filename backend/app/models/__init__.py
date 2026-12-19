"""SQLAlchemy models. Importing this package registers every table on Base.metadata."""

from app.models.user import OAuthAccount, Role, User
from app.models.event import Event, EventImage, Registration
from app.models.arena import Activity, ActivityKind, Option, Question, Submission, SubmissionStatus
from app.models.scoring import Achievement, PointsEntry, UserAchievement
from app.models.content import Announcement, Resource, SiteSetting, SocialLink, Stat

__all__ = [
    "Achievement",
    "Activity",
    "ActivityKind",
    "Announcement",
    "Event",
    "EventImage",
    "OAuthAccount",
    "Option",
    "PointsEntry",
    "Question",
    "Registration",
    "Resource",
    "Role",
    "SiteSetting",
    "SocialLink",
    "Stat",
    "Submission",
    "SubmissionStatus",
    "User",
    "UserAchievement",
]
