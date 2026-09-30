"""create_workflow_tables

Revision ID: a1b2c3d4e5f6
Revises: ef99ce25f66d
Create Date: 2026-09-27 08:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, Sequence[str], None] = 'ef99ce25f66d'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Projects table
    op.create_table(
        'projects',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('institution', sa.String(length=255), nullable=False),
        sa.Column('domain', sa.String(length=128), nullable=False),
        sa.Column('work_date', sa.String(length=100), nullable=False),
        sa.Column('work_time', sa.String(length=100), nullable=False),
        sa.Column('mode', sa.String(length=50), nullable=False, server_default='OFFLINE'),
        sa.Column('location', sa.String(length=255), nullable=False),
        sa.Column('requirements', sa.Text(), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='ACTIVE'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_projects_id'), 'projects', ['id'], unique=False)
    op.create_index(op.f('ix_projects_name'), 'projects', ['name'], unique=False)
    op.create_index(op.f('ix_projects_institution'), 'projects', ['institution'], unique=False)
    op.create_index(op.f('ix_projects_domain'), 'projects', ['domain'], unique=False)
    op.create_index(op.f('ix_projects_status'), 'projects', ['status'], unique=False)

    # 2. Candidate Invitations table
    op.create_table(
        'candidate_invitations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('application_id', sa.Integer(), nullable=False),
        sa.Column('project_id', sa.Integer(), nullable=False),
        sa.Column('availability_token', sa.String(length=128), nullable=False),
        sa.Column('interview_token', sa.String(length=128), nullable=False),
        sa.Column('availability_status', sa.String(length=50), nullable=False, server_default='PENDING'),
        sa.Column('availability_responded_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('availability_notes', sa.Text(), nullable=True),
        sa.Column('interview_status', sa.String(length=50), nullable=False, server_default='INVITED'),
        sa.Column('token_expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('invitation_sent_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['application_id'], ['applications.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['project_id'], ['projects.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_candidate_invitations_id'), 'candidate_invitations', ['id'], unique=False)
    op.create_index(op.f('ix_candidate_invitations_application_id'), 'candidate_invitations', ['application_id'], unique=False)
    op.create_index(op.f('ix_candidate_invitations_project_id'), 'candidate_invitations', ['project_id'], unique=False)
    op.create_index(op.f('ix_candidate_invitations_availability_token'), 'candidate_invitations', ['availability_token'], unique=True)
    op.create_index(op.f('ix_candidate_invitations_interview_token'), 'candidate_invitations', ['interview_token'], unique=True)
    op.create_index(op.f('ix_candidate_invitations_availability_status'), 'candidate_invitations', ['availability_status'], unique=False)
    op.create_index(op.f('ix_candidate_invitations_interview_status'), 'candidate_invitations', ['interview_status'], unique=False)

    # 3. Interviews table
    op.create_table(
        'interviews',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('invitation_id', sa.Integer(), nullable=True),
        sa.Column('application_id', sa.Integer(), nullable=False),
        sa.Column('project_id', sa.Integer(), nullable=True),
        sa.Column('interview_status', sa.String(length=50), nullable=False, server_default='CREATED'),
        sa.Column('current_step', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_steps', sa.Integer(), nullable=False, server_default='5'),
        sa.Column('total_score', sa.Integer(), nullable=True),
        sa.Column('technical_knowledge_score', sa.Integer(), nullable=True),
        sa.Column('accuracy_score', sa.Integer(), nullable=True),
        sa.Column('problem_solving_score', sa.Integer(), nullable=True),
        sa.Column('communication_score', sa.Integer(), nullable=True),
        sa.Column('teaching_ability_score', sa.Integer(), nullable=True),
        sa.Column('topic_explanation_score', sa.Integer(), nullable=True),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['application_id'], ['applications.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['invitation_id'], ['candidate_invitations.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['project_id'], ['projects.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_interviews_id'), 'interviews', ['id'], unique=False)
    op.create_index(op.f('ix_interviews_application_id'), 'interviews', ['application_id'], unique=False)
    op.create_index(op.f('ix_interviews_invitation_id'), 'interviews', ['invitation_id'], unique=False)
    op.create_index(op.f('ix_interviews_project_id'), 'interviews', ['project_id'], unique=False)
    op.create_index(op.f('ix_interviews_interview_status'), 'interviews', ['interview_status'], unique=False)
    op.create_index(op.f('ix_interviews_total_score'), 'interviews', ['total_score'], unique=False)
    op.create_index(op.f('ix_interviews_completed_at'), 'interviews', ['completed_at'], unique=False)

    # 4. Interview Questions table
    op.create_table(
        'interview_questions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('interview_id', sa.Integer(), nullable=False),
        sa.Column('question_index', sa.Integer(), nullable=False),
        sa.Column('category', sa.String(length=50), nullable=False, server_default='TECHNICAL'),
        sa.Column('question_text', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['interview_id'], ['interviews.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_interview_questions_id'), 'interview_questions', ['id'], unique=False)
    op.create_index(op.f('ix_interview_questions_interview_id'), 'interview_questions', ['interview_id'], unique=False)

    # 5. Interview Answers table
    op.create_table(
        'interview_answers',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('interview_id', sa.Integer(), nullable=False),
        sa.Column('question_id', sa.Integer(), nullable=False),
        sa.Column('audio_filename', sa.String(length=255), nullable=True),
        sa.Column('audio_content_type', sa.String(length=100), nullable=True),
        sa.Column('audio_size', sa.Integer(), nullable=True),
        sa.Column('transcript', sa.Text(), nullable=True),
        sa.Column('duration_seconds', sa.Integer(), nullable=True),
        sa.Column('answered_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['interview_id'], ['interviews.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['question_id'], ['interview_questions.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_interview_answers_id'), 'interview_answers', ['id'], unique=False)
    op.create_index(op.f('ix_interview_answers_interview_id'), 'interview_answers', ['interview_id'], unique=False)
    op.create_index(op.f('ix_interview_answers_question_id'), 'interview_answers', ['question_id'], unique=True)

    # 6. Interview Evaluations table
    op.create_table(
        'interview_evaluations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('interview_id', sa.Integer(), nullable=False),
        sa.Column('technical_knowledge', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('accuracy', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('problem_solving', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('communication', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('teaching_ability', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('topic_explanation', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_score', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('strengths', sa.Text(), nullable=True),
        sa.Column('improvements', sa.Text(), nullable=True),
        sa.Column('raw_feedback', sa.Text(), nullable=True),
        sa.Column('evaluated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['interview_id'], ['interviews.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_interview_evaluations_id'), 'interview_evaluations', ['id'], unique=False)
    op.create_index(op.f('ix_interview_evaluations_interview_id'), 'interview_evaluations', ['interview_id'], unique=True)
    op.create_index(op.f('ix_interview_evaluations_total_score'), 'interview_evaluations', ['total_score'], unique=False)

    # 7. Project Allocations table
    op.create_table(
        'project_allocations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('project_id', sa.Integer(), nullable=False),
        sa.Column('application_id', sa.Integer(), nullable=False),
        sa.Column('interview_id', sa.Integer(), nullable=True),
        sa.Column('work_status', sa.String(length=50), nullable=False, server_default='SELECTED'),
        sa.Column('allocated_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('admin_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['application_id'], ['applications.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['interview_id'], ['interviews.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['project_id'], ['projects.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_project_allocations_id'), 'project_allocations', ['id'], unique=False)
    op.create_index(op.f('ix_project_allocations_application_id'), 'project_allocations', ['application_id'], unique=False)
    op.create_index(op.f('ix_project_allocations_project_id'), 'project_allocations', ['project_id'], unique=False)
    op.create_index(op.f('ix_project_allocations_interview_id'), 'project_allocations', ['interview_id'], unique=False)
    op.create_index(op.f('ix_project_allocations_work_status'), 'project_allocations', ['work_status'], unique=False)


def downgrade() -> None:
    op.drop_table('project_allocations')
    op.drop_table('interview_evaluations')
    op.drop_table('interview_answers')
    op.drop_table('interview_questions')
    op.drop_table('interviews')
    op.drop_table('candidate_invitations')
    op.drop_table('projects')
