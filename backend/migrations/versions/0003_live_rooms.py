"""live arena rooms

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-20
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import app.core.database

revision: str = "0003"
down_revision: Union[str, None] = "0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "live_rooms",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("code", sa.String(length=12), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("is_open", sa.Boolean(), nullable=False),
        sa.Column("phase", sa.Enum("waiting", "image_recreation", "prompt_rescue", "finished", name="live_room_phase"), nullable=False),
        sa.Column("subphase", sa.Enum("idle", "reveal", "writing", "results", name="live_room_subphase"), nullable=False),
        sa.Column("phase_started_at", app.core.database.UTCDateTime(timezone=True), nullable=True),
        sa.Column("phase_deadline_at", app.core.database.UTCDateTime(timezone=True), nullable=True),
        sa.Column("config", sa.JSON(), nullable=False),
        sa.Column("created_at", app.core.database.UTCDateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("code"),
    )
    op.create_index("ix_live_rooms_code", "live_rooms", ["code"])

    op.create_table(
        "live_room_members",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("room_id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("display_name", sa.String(length=120), nullable=False),
        sa.Column("total_points", sa.Integer(), nullable=False),
        sa.Column("joined_at", app.core.database.UTCDateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["room_id"], ["live_rooms.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("room_id", "user_id", name="uq_live_member"),
    )
    op.create_index("ix_live_room_members_room_id", "live_room_members", ["room_id"])
    op.create_index("ix_live_room_members_user_id", "live_room_members", ["user_id"])
    op.create_index("ix_live_members_room_points", "live_room_members", ["room_id", "total_points"])

    op.create_table(
        "live_round_submissions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("room_id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("round_key", sa.String(length=40), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("link_url", sa.String(length=1000), nullable=True),
        sa.Column("score", sa.Integer(), nullable=True),
        sa.Column("max_score", sa.Integer(), nullable=False),
        sa.Column("scored_at", app.core.database.UTCDateTime(timezone=True), nullable=True),
        sa.Column("submitted_at", app.core.database.UTCDateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["room_id"], ["live_rooms.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("room_id", "user_id", "round_key", name="uq_live_round_submit"),
    )
    op.create_index("ix_live_round_submissions_room_id", "live_round_submissions", ["room_id"])
    op.create_index("ix_live_round_submissions_user_id", "live_round_submissions", ["user_id"])
    op.create_index("ix_live_subs_room_round", "live_round_submissions", ["room_id", "round_key"])


def downgrade() -> None:
    op.drop_index("ix_live_subs_room_round", table_name="live_round_submissions")
    op.drop_index("ix_live_round_submissions_user_id", table_name="live_round_submissions")
    op.drop_index("ix_live_round_submissions_room_id", table_name="live_round_submissions")
    op.drop_table("live_round_submissions")
    op.drop_index("ix_live_members_room_points", table_name="live_room_members")
    op.drop_index("ix_live_room_members_user_id", table_name="live_room_members")
    op.drop_index("ix_live_room_members_room_id", table_name="live_room_members")
    op.drop_table("live_room_members")
    op.drop_index("ix_live_rooms_code", table_name="live_rooms")
    op.drop_table("live_rooms")
    sa.Enum(name="live_room_phase").drop(op.get_bind(), checkfirst=True)
    sa.Enum(name="live_room_subphase").drop(op.get_bind(), checkfirst=True)
