"""add_phase4_ai_fields

Revision ID: c3d4e5f6a7b8
Revises: b2c3d4e5f6a7
Create Date: 2026-09-27 08:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c3d4e5f6a7b8'
down_revision: Union[str, Sequence[str], None] = 'b2c3d4e5f6a7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add AI audit metadata to interviews
    op.add_column('interviews', sa.Column('ai_provider', sa.String(length=50), nullable=True, server_default='mock'))
    op.add_column('interviews', sa.Column('ai_model', sa.String(length=100), nullable=True))
    op.add_column('interviews', sa.Column('prompt_version', sa.String(length=20), nullable=True, server_default='v1'))

    # Add AI question metadata to interview_questions
    op.add_column('interview_questions', sa.Column('difficulty', sa.String(length=20), nullable=True, server_default='MEDIUM'))
    op.add_column('interview_questions', sa.Column('expected_topics', sa.Text(), nullable=True))
    op.add_column('interview_questions', sa.Column('reasoning_summary', sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column('interview_questions', 'reasoning_summary')
    op.drop_column('interview_questions', 'expected_topics')
    op.drop_column('interview_questions', 'difficulty')
    op.drop_column('interviews', 'prompt_version')
    op.drop_column('interviews', 'ai_model')
    op.drop_column('interviews', 'ai_provider')
