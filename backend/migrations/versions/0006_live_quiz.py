"""live arena: quiz replaces code fix

Revision ID: 0006
Revises: 0005
Create Date: 2026-12-21
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0006"
down_revision: Union[str, None] = "0005"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    if op.get_bind().dialect.name == "postgresql":
        with op.get_context().autocommit_block():
            op.execute(sa.text("ALTER TYPE live_room_phase ADD VALUE IF NOT EXISTS 'quiz'"))
    # A room left on Code Fix waits at the quiz. Old Code Fix entries and their points are kept.
    op.execute(sa.text("UPDATE live_rooms SET phase = 'quiz', subphase = 'idle' WHERE phase = 'code_fix'"))


def downgrade() -> None:
    op.execute(sa.text("UPDATE live_rooms SET phase = 'code_fix', subphase = 'idle' WHERE phase = 'quiz'"))
