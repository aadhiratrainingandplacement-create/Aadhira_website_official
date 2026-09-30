"""add_phase7_allocation_fields

Revision ID: e5f6a7b8c9d0
Revises: d4e5f6a7b8c9
Create Date: 2026-09-27 09:15:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e5f6a7b8c9d0'
down_revision: Union[str, Sequence[str], None] = 'd4e5f6a7b8c9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Add allocated_by and notification columns to project_allocations
    op.add_column('project_allocations', sa.Column('allocated_by', sa.String(length=255), nullable=True))
    op.add_column('project_allocations', sa.Column('notification_status', sa.String(length=50), nullable=True, server_default='PENDING'))
    op.add_column('project_allocations', sa.Column('notification_sent_at', sa.DateTime(timezone=True), nullable=True))
    
    # 2. Add unique constraint on (project_id, application_id)
    op.create_unique_constraint('uq_project_application_allocation', 'project_allocations', ['project_id', 'application_id'])


def downgrade() -> None:
    op.drop_constraint('uq_project_application_allocation', 'project_allocations', type_='unique')
    op.drop_column('project_allocations', 'notification_sent_at')
    op.drop_column('project_allocations', 'notification_status')
    op.drop_column('project_allocations', 'allocated_by')
