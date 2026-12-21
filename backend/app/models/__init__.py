"""SQLAlchemy models. Importing this package registers every table on Base.metadata."""

from app.models.user import OAuthAccount, Role, User
from app.models.event import Event, EventImage, Registration
from app.models.arena import Activity, ActivityKind, Option, Question, Submission, SubmissionStatus
from app.models.scoring import Achievement, PointsEntry, UserAchievement
from app.models.content import Announcement, Resource, SiteSetting, SocialLink, Stat
from app.models.rewards import Redemption, RedemptionStatus, Reward
from app.models.live_room import LiveRoom, LiveRoomMember, LiveRoundSubmission, RoomPhase, RoomSubphase

__all__ = [
    "Achievement",
    "Activity",
    "ActivityKind",
    "Announcement",
    "Event",
    "EventImage",
    "LiveRoom",
    "LiveRoomMember",
    "LiveRoundSubmission",
    "OAuthAccount",
    "Option",
    "PointsEntry",
    "Question",
    "Redemption",
    "RedemptionStatus",
    "Registration",
    "Resource",
    "Reward",
    "Role",
    "RoomPhase",
    "RoomSubphase",
    "SiteSetting",
    "SocialLink",
    "Stat",
    "Submission",
    "SubmissionStatus",
    "User",
    "UserAchievement",
]
