from datetime import datetime
from typing import Annotated, Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.models.live_room import RoomPhase, RoomSubphase
from app.schemas.common import ORM, SafeUrl


RoundKey = Literal["image_creation_1", "image_creation_2", "murder_mystery", "code_fix"]

ROUND_KEYS: tuple[RoundKey, ...] = ("image_creation_1", "image_creation_2", "murder_mystery", "code_fix")

DEFAULT_MURDER_TEMPLATE = (
    "ROOM: <room-code>\n"
    "PLAYER: <your-username>\n"
    "CULPRIT:\n"
    "WEAPON:\n"
    "LOCATION:\n"
    "MOTIVE:\n"
    "KEY_CLUE:\n"
)


class ChallengeConfig(BaseModel):
    """Shared ChatGPT + proof config for playable rounds."""

    title: str = "Challenge"
    instructions: str = ""
    view_seconds: int = Field(default=20, ge=5, le=600)
    write_seconds: int = Field(default=180, ge=30, le=1800)
    max_points: int = Field(default=100, ge=1, le=1000)
    reference_image_url: SafeUrl = None
    reveal_image_url: SafeUrl = None  # optional second reveal asset
    chatgpt_url: SafeUrl = None
    answer_template: str = ""  # shown to players (murder mystery structured proof)
    scoring_keywords: list[str] = Field(default_factory=list)  # admin-only; stripped from public config


class MasterclassConfig(BaseModel):
    title: str = "Masterclass"
    headline: str = "Mentor session in progress"
    body: str = (
        "Hang tight while the hosts teach. This screen stays up during the masterclass — "
        "the next challenge unlocks when they advance the room."
    )
    tips: list[str] = Field(
        default_factory=lambda: [
            "Be specific: subject, style, constraints",
            "Iterate — change one thing at a time",
            "Ask ChatGPT to explain its choices",
        ]
    )


class RoomConfig(BaseModel):
    image_creation_1: ChallengeConfig = Field(
        default_factory=lambda: ChallengeConfig(
            title="Image Creation — Round 1",
            instructions="Memorize the reference, recreate it in ChatGPT, then upload your result image.",
        )
    )
    image_creation_2: ChallengeConfig = Field(
        default_factory=lambda: ChallengeConfig(
            title="Image Creation — Round 2",
            instructions="New reference — memorize it, recreate in ChatGPT, then upload your result.",
        )
    )
    masterclass: MasterclassConfig = Field(default_factory=MasterclassConfig)
    murder_mystery: ChallengeConfig = Field(
        default_factory=lambda: ChallengeConfig(
            title="Murder Mystery",
            instructions="Open ChatGPT, solve the case, then paste your structured answer block (include ROOM + PLAYER).",
            answer_template=DEFAULT_MURDER_TEMPLATE,
            write_seconds=300,  # 5 minutes
        )
    )
    code_fix: ChallengeConfig = Field(
        default_factory=lambda: ChallengeConfig(
            title="Code Fix",
            instructions="Open ChatGPT, fix the broken code there, then upload your corrected code file.",
            write_seconds=300,
        )
    )


# ---- look of the Arena (site-wide, set in Admin -> Live Arena) ----

# Strict hex only: these end up in inline styles on every player's screen.
HexColor = Annotated[str, Field(pattern=r"^#[0-9a-fA-F]{6}$")]


class WarpTheme(BaseModel):
    """The tunnel between the TV and a room."""

    intensity: Literal["calm", "normal", "wild"] = "calm"
    speed: float = Field(default=1.0, ge=0.5, le=2.0)  # 2 = twice as fast
    colors: list[HexColor] = Field(default_factory=lambda: ["#4cc9f0", "#7b6cf6", "#2a6fdb"], min_length=1, max_length=4)
    background: HexColor = "#05060f"


class ScreenTheme(BaseModel):
    accent: HexColor
    second: HexColor
    background: HexColor


def _screen(accent: str, second: str, background: str) -> Any:
    return Field(default_factory=lambda: ScreenTheme(accent=accent, second=second, background=background))


class ArenaTheme(BaseModel):
    warp: WarpTheme = Field(default_factory=WarpTheme)
    lobby: ScreenTheme = _screen("#4cd7f6", "#8b7cf8", "#070b16")
    image: ScreenTheme = _screen("#ff6b57", "#ffb48a", "#150609")
    masterclass: ScreenTheme = _screen("#ffd166", "#5cc8ff", "#0a1030")
    mystery: ScreenTheme = _screen("#e6d3a8", "#ef4b5a", "#0a0d14")
    code: ScreenTheme = _screen("#4ff0a0", "#ff6474", "#03110b")
    finished: ScreenTheme = _screen("#ffd166", "#f062c0", "#130822")


class LiveRoomCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    config: RoomConfig | None = None


class LiveRoomUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    is_open: bool | None = None
    config: RoomConfig | None = None


class PhaseUpdate(BaseModel):
    phase: RoomPhase
    subphase: RoomSubphase = RoomSubphase.idle


class JoinIn(BaseModel):
    code: str = Field(min_length=4, max_length=12)


class LiveSubmitIn(BaseModel):
    """Players work in ChatGPT; they submit an uploaded artifact and/or pasted content."""

    content: str = Field(default="", max_length=20000)
    image_url: SafeUrl = None  # result image OR uploaded code file URL
    link_url: SafeUrl = None

    @model_validator(mode="after")
    def require_artifact(self) -> "LiveSubmitIn":
        if not (self.content.strip() or self.image_url or self.link_url):
            raise ValueError("Submit your answer, image, or code file")
        return self


class ScoreIn(BaseModel):
    user_id: UUID
    round_key: RoundKey
    score: int = Field(ge=0, le=1000)


class LeaderboardRow(BaseModel):
    rank: int
    user_id: UUID
    display_name: str
    username: str | None = None
    total_points: int
    is_me: bool = False


class MyRoundStatus(BaseModel):
    round_key: RoundKey
    submitted: bool
    score: int | None = None
    max_score: int | None = None


class LiveRoomState(ORM):
    id: int
    code: str
    title: str
    is_open: bool
    phase: RoomPhase
    subphase: RoomSubphase
    phase_started_at: datetime | None
    phase_deadline_at: datetime | None
    server_now: datetime
    member_count: int
    config: dict[str, Any]  # public-safe config (no scoring_keywords)
    my_rounds: list[MyRoundStatus] = Field(default_factory=list)
    my_points: int = 0
    theme: ArenaTheme = Field(default_factory=ArenaTheme)


class LiveRoomAdmin(LiveRoomState):
    created_at: datetime
    full_config: dict[str, Any]


class LiveSubmissionAdmin(ORM):
    id: int
    user_id: UUID
    display_name: str
    username: str | None = None
    round_key: str
    content: str
    image_url: str | None = None
    link_url: str | None
    score: int | None
    max_score: int
    submitted_at: datetime
