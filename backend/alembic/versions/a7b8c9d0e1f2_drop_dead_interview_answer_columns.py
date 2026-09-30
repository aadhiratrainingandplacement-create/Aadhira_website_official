"""drop_dead_interview_answer_columns

Revision ID: a7b8c9d0e1f2
Revises: f6a7b8c9d0e1
Create Date: 2026-09-27 12:50:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a7b8c9d0e1f2'
down_revision: Union[str, Sequence[str], None] = 'f6a7b8c9d0e1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Drop redundant, dead columns from interview_answers table
    op.drop_column('interview_answers', 'audio_duration_seconds')
    op.drop_column('interview_answers', 'audio_size')
    op.drop_column('interview_answers', 'audio_content_type')


def downgrade() -> None:
    # Re-create columns if downgraded
    op.add_column('interview_answers', sa.Column('audio_content_type', sa.String(length=100), nullable=True))
    op.add_column('interview_answers', sa.Column('audio_size', sa.Integer(), nullable=True))
    op.add_column('interview_answers', sa.Column('audio_duration_seconds', sa.Integer(), nullable=True))
