"""remove_interviews_and_allocations_add_project_fields

Revision ID: c9d0e1f2a3b4
Revises: b8c9d0e1f2a3
Create Date: 2026-10-02 18:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c9d0e1f2a3b4'
down_revision: Union[str, Sequence[str], None] = 'b8c9d0e1f2a3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Drop interview and allocation child/parent tables in dependency order
    # (Drop child tables before parent tables to satisfy foreign key constraints)
    conn = op.get_bind()
    inspector = sa.inspect(conn)
    existing_tables = inspector.get_table_names()

    if 'interview_answer_evaluations' in existing_tables:
        op.drop_table('interview_answer_evaluations')

    if 'interview_evaluations' in existing_tables:
        op.drop_table('interview_evaluations')

    if 'interview_answers' in existing_tables:
        op.drop_table('interview_answers')

    if 'interview_questions' in existing_tables:
        op.drop_table('interview_questions')

    if 'project_allocations' in existing_tables:
        op.drop_table('project_allocations')

    if 'interviews' in existing_tables:
        op.drop_table('interviews')

    # 2. Drop interview columns and indexes from candidate_invitations
    ci_indexes = [idx['name'] for idx in inspector.get_indexes('candidate_invitations')]
    if 'ix_candidate_invitations_interview_status' in ci_indexes:
        op.drop_index('ix_candidate_invitations_interview_status', table_name='candidate_invitations')
    if 'ix_candidate_invitations_interview_token' in ci_indexes:
        op.drop_index('ix_candidate_invitations_interview_token', table_name='candidate_invitations')

    ci_columns = [col['name'] for col in inspector.get_columns('candidate_invitations')]
    if 'interview_status' in ci_columns:
        op.drop_column('candidate_invitations', 'interview_status')
    if 'interview_token' in ci_columns:
        op.drop_column('candidate_invitations', 'interview_token')

    # 3. Add 5 new columns to projects table
    proj_columns = [col['name'] for col in inspector.get_columns('projects')]
    if 'role' not in proj_columns:
        op.add_column('projects', sa.Column('role', sa.String(length=150), nullable=True))
        op.create_index(op.f('ix_projects_role'), 'projects', ['role'], unique=False)

    if 'category' not in proj_columns:
        op.add_column('projects', sa.Column('category', sa.String(length=100), nullable=True))
        op.create_index(op.f('ix_projects_category'), 'projects', ['category'], unique=False)

    if 'to_date' not in proj_columns:
        op.add_column('projects', sa.Column('to_date', sa.String(length=100), nullable=True))

    if 'duration_days' not in proj_columns:
        op.add_column('projects', sa.Column('duration_days', sa.Integer(), nullable=True))

    if 'venue' not in proj_columns:
        op.add_column('projects', sa.Column('venue', sa.String(length=255), nullable=True))


def downgrade() -> None:
    # Remove columns from projects
    op.drop_column('projects', 'venue')
    op.drop_column('projects', 'duration_days')
    op.drop_column('projects', 'to_date')
    op.drop_index(op.f('ix_projects_category'), table_name='projects')
    op.drop_column('projects', 'category')
    op.drop_index(op.f('ix_projects_role'), table_name='projects')
    op.drop_column('projects', 'role')

    # Add back columns to candidate_invitations
    op.add_column('candidate_invitations', sa.Column('interview_token', sa.String(length=128), nullable=True))
    op.add_column('candidate_invitations', sa.Column('interview_status', sa.String(length=50), nullable=True, server_default='INVITED'))
    op.create_index(op.f('ix_candidate_invitations_interview_token'), 'candidate_invitations', ['interview_token'], unique=True)
    op.create_index(op.f('ix_candidate_invitations_interview_status'), 'candidate_invitations', ['interview_status'], unique=False)
