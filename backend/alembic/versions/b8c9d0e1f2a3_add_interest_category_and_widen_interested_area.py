"""add_interest_category_and_widen_interested_area

Revision ID: b8c9d0e1f2a3
Revises: a7b8c9d0e1f2
Create Date: 2026-10-02 11:25:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b8c9d0e1f2a3'
down_revision: Union[str, Sequence[str], None] = 'a7b8c9d0e1f2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Widen existing interested_area column from String(128) to Text
    op.alter_column(
        'applications',
        'interested_area',
        existing_type=sa.String(length=128),
        type_=sa.Text(),
        existing_nullable=False,
    )
    # 2. Add nullable interest_category column
    op.add_column(
        'applications',
        sa.Column('interest_category', sa.String(length=100), nullable=True),
    )
    op.create_index(
        op.f('ix_applications_interest_category'),
        'applications',
        ['interest_category'],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f('ix_applications_interest_category'), table_name='applications')
    op.drop_column('applications', 'interest_category')
    op.alter_column(
        'applications',
        'interested_area',
        existing_type=sa.Text(),
        type_=sa.String(length=128),
        existing_nullable=False,
    )
