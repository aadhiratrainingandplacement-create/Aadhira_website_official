"""add_phase8_work_execution_fields

Revision ID: f6a7b8c9d0e1
Revises: e5f6a7b8c9d0
Create Date: 2026-09-27 09:35:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f6a7b8c9d0e1'
down_revision: Union[str, Sequence[str], None] = 'e5f6a7b8c9d0'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add attendance and work execution lifecycle columns to project_allocations
    op.add_column(
        'project_allocations',
        sa.Column('attendance_status', sa.String(length=50), nullable=False, server_default='PENDING')
    )
    op.create_index(
        op.f('ix_project_allocations_attendance_status'),
        'project_allocations',
        ['attendance_status'],
        unique=False
    )
    op.add_column('project_allocations', sa.Column('started_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('project_allocations', sa.Column('started_by', sa.String(length=255), nullable=True))
    op.add_column('project_allocations', sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('project_allocations', sa.Column('completed_by', sa.String(length=255), nullable=True))
    op.add_column('project_allocations', sa.Column('completion_notes', sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column('project_allocations', 'completion_notes')
    op.drop_column('project_allocations', 'completed_by')
    op.drop_column('project_allocations', 'completed_at')
    op.drop_column('project_allocations', 'started_by')
    op.drop_column('project_allocations', 'started_at')
    op.drop_index(op.f('ix_project_allocations_attendance_status'), table_name='project_allocations')
    op.drop_column('project_allocations', 'attendance_status')
