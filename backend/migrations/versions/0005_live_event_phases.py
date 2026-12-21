"""live arena event phases + remaps

Revision ID: 0005
Revises: 0004
Create Date: 2026-12-21

Adds image_creation_1/2, masterclass, murder_mystery, code_fix.
Remaps legacy image_recreation â†’ image_creation_1, prompt_rescue â†’ murder_mystery.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0005"
down_revision: Union[str, None] = "0004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_NEW_PHASES = (
    "image_creation_1",
    "image_creation_2",
    "masterclass",
    "murder_mystery",
    "code_fix",
)


def upgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        with op.get_context().autocommit_block():
            for value in _NEW_PHASES:
                op.execute(sa.text(f"ALTER TYPE live_room_phase ADD VALUE IF NOT EXISTS '{value}'"))

    op.execute(sa.text("UPDATE live_rooms SET phase = 'image_creation_1' WHERE phase = 'image_recreation'"))
    op.execute(sa.text("UPDATE live_rooms SET phase = 'murder_mystery' WHERE phase = 'prompt_rescue'"))
    op.execute(
        sa.text("UPDATE live_round_submissions SET round_key = 'image_creation_1' WHERE round_key = 'image_recreation'")
    )
    op.execute(
        sa.text("UPDATE live_round_submissions SET round_key = 'murder_mystery' WHERE round_key = 'prompt_rescue'")
    )


def downgrade() -> None:
    op.execute(sa.text("UPDATE live_rooms SET phase = 'image_recreation' WHERE phase = 'image_creation_1'"))
    op.execute(
        sa.text(
            "UPDATE live_rooms SET phase = 'prompt_rescue' "
            "WHERE phase IN ('murder_mystery', 'image_creation_2', 'masterclass', 'code_fix')"
        )
    )
    op.execute(
        sa.text("UPDATE live_round_submissions SET round_key = 'image_recreation' WHERE round_key = 'image_creation_1'")
    )
    op.execute(
        sa.text(
            "UPDATE live_round_submissions SET round_key = 'prompt_rescue' "
            "WHERE round_key IN ('murder_mystery', 'image_creation_2', 'code_fix')"
        )
    )
