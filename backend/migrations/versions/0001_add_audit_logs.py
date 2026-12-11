"""Add persistent administrator audit history.

Revision ID: 0001_add_audit_logs
Revises:
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect
from app.database import Base
from app import models  # noqa: F401

revision = "0001_add_audit_logs"
down_revision = None
branch_labels = None
depends_on = None

def upgrade():
    bind = op.get_bind()
    # Idempotently create missing tables, preserving rows in all existing tables.
    Base.metadata.create_all(bind=bind)
    additions = {
        "bikes": {"frame_size": "VARCHAR(80) NOT NULL DEFAULT 'To be confirmed'", "wheel_size": "VARCHAR(80) NOT NULL DEFAULT 'To be confirmed'", "features": "TEXT NOT NULL DEFAULT ''"},
        "bookings": {"customer_message": "TEXT NOT NULL DEFAULT ''", "lookup_token_hash": "VARCHAR(64) NOT NULL DEFAULT ''"},
        "routes": {"photo_url": "VARCHAR(500) NOT NULL DEFAULT ''", "difficulty": "VARCHAR(80) NOT NULL DEFAULT 'To be verified'", "road_condition": "VARCHAR(160) NOT NULL DEFAULT 'To be verified'", "terrain": "VARCHAR(160) NOT NULL DEFAULT 'To be verified'", "best_time": "VARCHAR(160) NOT NULL DEFAULT 'To be verified'", "safety_note": "TEXT NOT NULL DEFAULT 'Check local conditions before riding.'"},
    }
    inspector = inspect(bind)
    for table, columns in additions.items():
        existing = {column["name"] for column in inspector.get_columns(table)}
        for name, definition in columns.items():
            if name not in existing:
                op.execute(sa.text(f"ALTER TABLE {table} ADD COLUMN {name} {definition}"))

def downgrade():
    # Audit history is retained by design; destructive downgrade is intentionally omitted.
    pass
