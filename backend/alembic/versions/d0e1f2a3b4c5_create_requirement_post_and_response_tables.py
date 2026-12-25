"""create_requirement_post_and_response_tables

Revision ID: d0e1f2a3b4c5
Revises: c9d0e1f2a3b4
Create Date: 2026-10-06 04:30:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd0e1f2a3b4c5'
down_revision: Union[str, Sequence[str], None] = 'c9d0e1f2a3b4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Create requirement_posts table
    op.create_table(
        'requirement_posts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('role', sa.String(length=255), nullable=False),
        sa.Column('no_of_days', sa.Integer(), nullable=False),
        sa.Column('dates', sa.Text(), nullable=False),
        sa.Column('colleges', sa.Text(), nullable=False),
        sa.Column('locations', sa.Text(), nullable=False),
        sa.Column('trainers_required', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='ACTIVE'),
        sa.Column('created_by', sa.String(length=255), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('closed_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_requirement_posts_id'), 'requirement_posts', ['id'], unique=False)
    op.create_index(op.f('ix_requirement_posts_role'), 'requirement_posts', ['role'], unique=False)
    op.create_index(op.f('ix_requirement_posts_status'), 'requirement_posts', ['status'], unique=False)

    # 2. Create requirement_responses table
    op.create_table(
        'requirement_responses',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('requirement_post_id', sa.Integer(), nullable=False),
        sa.Column('application_id', sa.Integer(), nullable=False),
        sa.Column('response_token', sa.String(length=128), nullable=False),
        sa.Column('availability_status', sa.String(length=50), nullable=False, server_default='PENDING'),
        sa.Column('chosen_location', sa.String(length=255), nullable=True),
        sa.Column('chosen_college', sa.String(length=255), nullable=True),
        sa.Column('email_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('responded_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['application_id'], ['applications.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['requirement_post_id'], ['requirement_posts.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_requirement_responses_id'), 'requirement_responses', ['id'], unique=False)
    op.create_index(op.f('ix_requirement_responses_requirement_post_id'), 'requirement_responses', ['requirement_post_id'], unique=False)
    op.create_index(op.f('ix_requirement_responses_application_id'), 'requirement_responses', ['application_id'], unique=False)
    op.create_index(op.f('ix_requirement_responses_response_token'), 'requirement_responses', ['response_token'], unique=True)
    op.create_index(op.f('ix_requirement_responses_availability_status'), 'requirement_responses', ['availability_status'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_requirement_responses_availability_status'), table_name='requirement_responses')
    op.drop_index(op.f('ix_requirement_responses_response_token'), table_name='requirement_responses')
    op.drop_index(op.f('ix_requirement_responses_application_id'), table_name='requirement_responses')
    op.drop_index(op.f('ix_requirement_responses_requirement_post_id'), table_name='requirement_responses')
    op.drop_index(op.f('ix_requirement_responses_id'), table_name='requirement_responses')
    op.drop_table('requirement_responses')

    op.drop_index(op.f('ix_requirement_posts_status'), table_name='requirement_posts')
    op.drop_index(op.f('ix_requirement_posts_role'), table_name='requirement_posts')
    op.drop_index(op.f('ix_requirement_posts_id'), table_name='requirement_posts')
    op.drop_table('requirement_posts')
