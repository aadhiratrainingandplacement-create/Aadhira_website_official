"""add_phase5_stt_and_eval_fields

Revision ID: d4e5f6a7b8c9
Revises: c3d4e5f6a7b8
Create Date: 2026-09-27 09:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd4e5f6a7b8c9'
down_revision: Union[str, Sequence[str], None] = 'c3d4e5f6a7b8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Add STT and Evaluation status to interviews
    op.add_column('interviews', sa.Column('stt_status', sa.String(length=50), nullable=False, server_default='PENDING'))
    op.add_column('interviews', sa.Column('evaluation_status', sa.String(length=50), nullable=False, server_default='PENDING'))
    op.add_column('interviews', sa.Column('evaluation_summary', sa.Text(), nullable=True))
    op.create_index(op.f('ix_interviews_stt_status'), 'interviews', ['stt_status'], unique=False)
    op.create_index(op.f('ix_interviews_evaluation_status'), 'interviews', ['evaluation_status'], unique=False)

    # 2. Add STT and Audio metadata to interview_answers
    op.add_column('interview_answers', sa.Column('audio_storage_key', sa.String(length=255), nullable=True))
    op.add_column('interview_answers', sa.Column('audio_mime_type', sa.String(length=100), nullable=True))
    op.add_column('interview_answers', sa.Column('audio_size_bytes', sa.Integer(), nullable=True))
    op.add_column('interview_answers', sa.Column('audio_duration_seconds', sa.Integer(), nullable=True))
    op.add_column('interview_answers', sa.Column('transcript_status', sa.String(length=50), nullable=False, server_default='PENDING'))
    op.add_column('interview_answers', sa.Column('transcript_provider', sa.String(length=50), nullable=True))
    op.add_column('interview_answers', sa.Column('transcript_model', sa.String(length=100), nullable=True))
    op.add_column('interview_answers', sa.Column('transcribed_at', sa.DateTime(timezone=True), nullable=True))
    op.create_index(op.f('ix_interview_answers_transcript_status'), 'interview_answers', ['transcript_status'], unique=False)

    # 3. Add fields to interview_evaluations
    op.add_column('interview_evaluations', sa.Column('evaluation_status', sa.String(length=50), nullable=False, server_default='COMPLETED'))
    op.add_column('interview_evaluations', sa.Column('evaluation_summary', sa.Text(), nullable=True))
    op.add_column('interview_evaluations', sa.Column('evaluation_provider', sa.String(length=50), nullable=True, server_default='mock'))
    op.add_column('interview_evaluations', sa.Column('evaluation_model', sa.String(length=100), nullable=True))
    op.add_column('interview_evaluations', sa.Column('prompt_version', sa.String(length=20), nullable=True, server_default='v1'))

    # 4. Create interview_answer_evaluations table
    op.create_table(
        'interview_answer_evaluations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('interview_answer_id', sa.Integer(), nullable=False),
        sa.Column('technical_knowledge', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('accuracy', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('problem_solving', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('communication', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('teaching_ability', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('topic_explanation', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_score', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('feedback', sa.Text(), nullable=True),
        sa.Column('strengths', sa.Text(), nullable=True),
        sa.Column('improvements', sa.Text(), nullable=True),
        sa.Column('evaluation_status', sa.String(length=50), nullable=False, server_default='COMPLETED'),
        sa.Column('evaluation_provider', sa.String(length=50), nullable=True, server_default='mock'),
        sa.Column('evaluation_model', sa.String(length=100), nullable=True),
        sa.Column('prompt_version', sa.String(length=20), nullable=True, server_default='v1'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['interview_answer_id'], ['interview_answers.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('interview_answer_id')
    )
    op.create_index(op.f('ix_interview_answer_evaluations_id'), 'interview_answer_evaluations', ['id'], unique=False)
    op.create_index(op.f('ix_interview_answer_evaluations_interview_answer_id'), 'interview_answer_evaluations', ['interview_answer_id'], unique=True)
    op.create_index(op.f('ix_interview_answer_evaluations_total_score'), 'interview_answer_evaluations', ['total_score'], unique=False)


def downgrade() -> None:
    op.drop_table('interview_answer_evaluations')
    op.drop_column('interview_evaluations', 'prompt_version')
    op.drop_column('interview_evaluations', 'evaluation_model')
    op.drop_column('interview_evaluations', 'evaluation_provider')
    op.drop_column('interview_evaluations', 'evaluation_summary')
    op.drop_column('interview_evaluations', 'evaluation_status')
    op.drop_index(op.f('ix_interview_answers_transcript_status'), table_name='interview_answers')
    op.drop_column('interview_answers', 'transcribed_at')
    op.drop_column('interview_answers', 'transcript_model')
    op.drop_column('interview_answers', 'transcript_provider')
    op.drop_column('interview_answers', 'transcript_status')
    op.drop_column('interview_answers', 'audio_duration_seconds')
    op.drop_column('interview_answers', 'audio_size_bytes')
    op.drop_column('interview_answers', 'audio_mime_type')
    op.drop_column('interview_answers', 'audio_storage_key')
    op.drop_index(op.f('ix_interviews_evaluation_status'), table_name='interviews')
    op.drop_index(op.f('ix_interviews_stt_status'), table_name='interviews')
    op.drop_column('interviews', 'evaluation_summary')
    op.drop_column('interviews', 'evaluation_status')
    op.drop_column('interviews', 'stt_status')
