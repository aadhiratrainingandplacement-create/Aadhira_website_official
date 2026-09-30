"""add_phase2_fields

Revision ID: b2c3d4e5f6a7
Revises: a1b2c3d4e5f6
Create Date: 2026-09-27 08:15:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b2c3d4e5f6a7'
down_revision: Union[str, Sequence[str], None] = 'a1b2c3d4e5f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add detailed timing and trainer requirements to projects
    op.add_column('projects', sa.Column('start_time', sa.String(length=50), nullable=True))
    op.add_column('projects', sa.Column('end_time', sa.String(length=50), nullable=True))
    op.add_column('projects', sa.Column('trainers_required', sa.Integer(), nullable=True, server_default='1'))
    op.add_column('projects', sa.Column('admin_notes', sa.Text(), nullable=True))

    # Add invitation lifecycle status column to candidate_invitations
    op.add_column('candidate_invitations', sa.Column('invitation_status', sa.String(length=50), nullable=False, server_default='SENT'))
    op.create_index(op.f('ix_candidate_invitations_invitation_status'), 'candidate_invitations', ['invitation_status'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_candidate_invitations_invitation_status'), table_name='candidate_invitations')
    op.drop_column('candidate_invitations', 'invitation_status')
    op.drop_column('projects', 'admin_notes')
    op.drop_column('projects', 'trainers_required')
    op.drop_column('projects', 'end_time')
    op.drop_column('projects', 'start_time')
