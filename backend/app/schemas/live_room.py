from datetime import datetime
from typing import Annotated, Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.models.live_room import RoomPhase, RoomSubphase
from app.schemas.common import ORM, SafeUrl


# Rounds with an entry that players send in and organisers score. The quiz scores itself.
RoundKey = Literal["image_creation_1", "image_creation_2", "murder_mystery"]

ROUND_KEYS: tuple[RoundKey, ...] = ("image_creation_1", "image_creation_2", "murder_mystery")
QUIZ = "quiz"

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
    gemini_url: SafeUrl = None  # players pick either assistant
    answer_template: str = ""  # shown to players (murder mystery structured proof)
    scoring_keywords: list[str] = Field(default_factory=list)  # admin-only; stripped from public config
    # Murder mystery: the right answers (admin-only). Several accepted answers can be split with |.
    answer_key: dict[str, str] = Field(default_factory=dict)
    speed_bonus: int = Field(default=0, ge=0, le=1000)  # most that submitting early can add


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


class QuizQuestion(BaseModel):
    prompt: str = Field(min_length=1, max_length=300)
    options: list[Annotated[str, Field(min_length=1, max_length=120)]] = Field(min_length=4, max_length=4)
    correct: int = Field(ge=0, le=3)  # which option; never sent to players


_DEFAULT_QUESTIONS: list[tuple[str, list[str], int]] = [
    ('What is a prompt?', ['The instruction you give an AI model', "The model's final answer", 'A type of graphics card', "The model's training data"], 0),
    ("Which prompt is most likely to get a useful result?", ["Write something nice", "Write a 50-word invite for a college coding contest, friendly tone", "Do your best", "Invite"], 1),
    ("An AI states a made-up fact with full confidence. What is this called?", ["Overclocking", "Compiling", "Hallucination", "Buffering"], 2),
    ("What does LLM stand for?", ["Linear Logic Machine", "Long Live Memory", "Local Learning Method", "Large Language Model"], 3),
    ("Giving a model a few examples of what you want inside the prompt is called…", ["Few-shot prompting", "Fine dining", "Hard coding", "Debugging"], 0),
    ("What is a token?", ["A login password", "A small chunk of text the model reads and writes", "A paid subscription", "A computer virus"], 1),
    ("The answer is close, but not quite right. What is the best next step?", ["Give up", "Send the exact same prompt ten times", "Say what to change and try again", "Restart your laptop"], 2),
    ("Which of these should you never paste into a public AI chatbot?", ["A public Wikipedia article", "A poem you made up", "A maths problem", "Your passwords"], 3),
    ("What limits how much text a model can consider at once?", ["Its context window", "Your screen size", "Your typing speed", "Your browser"], 0),
    ("You want the answer as a table with three columns. What should you do?", ["Hope for the best", "Ask for that format in the prompt", "Draw it yourself", "Use capital letters"], 1),
]


class QuizConfig(BaseModel):
    title: str = Field(default="Quiz", max_length=120)
    instructions: str = Field(default="Go as fast as you can: one tap per question, and time left turns into bonus points.", max_length=500)
    question_seconds: int = Field(default=15, ge=5, le=120)  # times the number of questions = time for the whole quiz
    points_per_question: int = Field(default=10, ge=1, le=100)
    speed_bonus: int = Field(default=100, ge=0, le=1000)  # most that finishing early can add
    questions: list[QuizQuestion] = Field(
        default_factory=lambda: [QuizQuestion(prompt=p, options=o, correct=c) for p, o, c in _DEFAULT_QUESTIONS],
        min_length=1,
        max_length=30,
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
            write_seconds=600,  # 10 minutes
            speed_bonus=50,
        )
    )
    quiz: QuizConfig = Field(default_factory=QuizConfig)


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
    quiz: ScreenTheme = _screen("#ffd23f", "#ff4f8b", "#22061c")
    finished: ScreenTheme = _screen("#ffd166", "#f062c0", "#130822")


class LiveRoomCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    config: RoomConfig | None = None
    event_id: int | None = None


class LiveRoomUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    is_open: bool | None = None
    config: RoomConfig | None = None
    event_id: int | None = None  # send null to unlink


class PhaseUpdate(BaseModel):
    phase: RoomPhase
    subphase: RoomSubphase = RoomSubphase.idle


class JoinIn(BaseModel):
    code: str = Field(min_length=4, max_length=12)


class LiveSubmitIn(BaseModel):
    """Players work in ChatGPT; they submit an uploaded image and/or pasted content."""

    content: str = Field(default="", max_length=20000)
    image_url: SafeUrl = None
    link_url: SafeUrl = None

    @model_validator(mode="after")
    def require_artifact(self) -> "LiveSubmitIn":
        if not (self.content.strip() or self.image_url or self.link_url):
            raise ValueError("Submit your answer or image")
        return self


class ScoreIn(BaseModel):
    user_id: UUID
    round_key: RoundKey
    score: int = Field(ge=0, le=1000)


class ScoreImportOut(BaseModel):
    updated: int = 0
    unchanged: int = 0
    ungraded: int = 0  # score is still null in the file
    problems: list[str] = Field(default_factory=list)


class QuizAnswerIn(BaseModel):
    index: int = Field(ge=0, le=29)
    choice: int = Field(ge=0, le=3)


class QuizState(BaseModel):
    """Where one player is in a started quiz."""

    stage: Literal["ready", "question", "finished", "done"]  # finished: this player; done: everyone
    index: int  # the question they are on
    total: int
    ends_at: datetime
    prompt: str = ""
    options: list[str] = Field(default_factory=list)
    results: list[bool] = Field(default_factory=list)  # right or wrong, per answer so far


class LeaderboardRow(BaseModel):
    rank: int
    user_id: UUID
    display_name: str
    username: str | None = None
    total_points: int
    is_me: bool = False


class MyRoundStatus(BaseModel):
    round_key: RoundKey | Literal["quiz"]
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
    config: dict[str, Any]  # public-safe config (no scoring_keywords, no quiz questions)
    my_rounds: list[MyRoundStatus] = Field(default_factory=list)
    my_points: int = 0
    quiz: QuizState | None = None
    theme: ArenaTheme = Field(default_factory=ArenaTheme)


class LiveRoomAdmin(LiveRoomState):
    created_at: datetime
    full_config: dict[str, Any]
    event_id: int | None = None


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
