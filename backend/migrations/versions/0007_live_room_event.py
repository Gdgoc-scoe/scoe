"""link live rooms to an event

Revision ID: 0007
Revises: 0006
Create Date: 2026-12-22
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0007"
down_revision: Union[str, None] = "0006"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("live_rooms") as b:
        b.add_column(sa.Column("event_id", sa.Integer(), nullable=True))
        b.create_index("ix_live_rooms_event_id", ["event_id"])
        b.create_foreign_key("fk_live_rooms_event_id", "events", ["event_id"], ["id"], ondelete="SET NULL")


def downgrade() -> None:
    with op.batch_alter_table("live_rooms") as b:
        b.drop_constraint("fk_live_rooms_event_id", type_="foreignkey")
        b.drop_index("ix_live_rooms_event_id")
        b.drop_column("event_id")
