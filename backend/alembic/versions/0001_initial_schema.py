"""Initial AquaSentinel SQLite schema matching backend/app/db/models.py.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-13 07:20:00
"""

from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0001_initial_schema"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _ensure_index(
    inspector: sa.Inspector,
    table_name: str,
    index_name: str,
    columns: list[str],
    unique: bool = False,
) -> None:
    existing = {idx["name"] for idx in inspector.get_indexes(table_name)}
    if index_name not in existing:
        op.create_index(index_name, table_name, columns, unique=unique)


def upgrade() -> None:
    """Create initial tables and indexes idempotently so existing DB rows are preserved."""
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_tables = set(inspector.get_table_names())

    if "wards" not in existing_tables:
        op.create_table(
            "wards",
            sa.Column("id", sa.String(length=64), nullable=False),
            sa.Column("code", sa.String(length=32), nullable=False),
            sa.Column("name", sa.String(length=128), nullable=False),
            sa.Column("population", sa.Integer(), nullable=False),
            sa.Column("vulnerability_index", sa.Float(), nullable=False),
            sa.Column("critical_facilities_count", sa.Integer(), nullable=False),
            sa.Column("centroid_lat", sa.Float(), nullable=False),
            sa.Column("centroid_lng", sa.Float(), nullable=False),
            sa.Column("boundary_geojson_json", sa.Text(), nullable=False),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint("code"),
        )

    if "pipeline_nodes" not in existing_tables:
        op.create_table(
            "pipeline_nodes",
            sa.Column("id", sa.String(length=64), nullable=False),
            sa.Column("name", sa.String(length=128), nullable=False),
            sa.Column("node_type", sa.String(length=32), nullable=False),
            sa.Column("ward_id", sa.String(length=64), nullable=False),
            sa.Column("lat", sa.Float(), nullable=False),
            sa.Column("lng", sa.Float(), nullable=False),
            sa.Column("elevation_m", sa.Float(), nullable=False),
            sa.Column("sensor_status", sa.String(length=32), nullable=False),
            sa.Column("last_seen_at", sa.String(length=32), nullable=True),
            sa.Column("metadata_json", sa.Text(), nullable=False),
            sa.ForeignKeyConstraint(["ward_id"], ["wards.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        _ensure_index(inspector, "pipeline_nodes", "ix_pipeline_nodes_ward_id", ["ward_id"])
    else:
        _ensure_index(inspector, "pipeline_nodes", "ix_pipeline_nodes_ward_id", ["ward_id"])

    if "pipeline_edges" not in existing_tables:
        op.create_table(
            "pipeline_edges",
            sa.Column("id", sa.String(length=64), nullable=False),
            sa.Column("from_node_id", sa.String(length=64), nullable=False),
            sa.Column("to_node_id", sa.String(length=64), nullable=False),
            sa.Column("diameter_mm", sa.Integer(), nullable=False),
            sa.Column("material", sa.String(length=64), nullable=False),
            sa.Column("length_m", sa.Float(), nullable=False),
            sa.Column("status", sa.String(length=32), nullable=False),
            sa.ForeignKeyConstraint(["from_node_id"], ["pipeline_nodes.id"]),
            sa.ForeignKeyConstraint(["to_node_id"], ["pipeline_nodes.id"]),
            sa.PrimaryKeyConstraint("id"),
        )

    if "sensor_readings" not in existing_tables:
        op.create_table(
            "sensor_readings",
            sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
            sa.Column("event_id", sa.String(length=128), nullable=False),
            sa.Column("node_id", sa.String(length=64), nullable=False),
            sa.Column("flow_lps", sa.Float(), nullable=False),
            sa.Column("pressure_bar", sa.Float(), nullable=False),
            sa.Column("status", sa.String(length=32), nullable=False),
            sa.Column("is_abnormal", sa.Boolean(), nullable=False),
            sa.Column("anomaly_reason", sa.String(length=256), nullable=True),
            sa.Column("observed_at", sa.String(length=32), nullable=False),
            sa.Column("sequence_no", sa.Integer(), nullable=False),
            sa.Column("ingested_at", sa.String(length=32), nullable=False),
            sa.Column("data_source", sa.String(length=64), nullable=False),
            sa.ForeignKeyConstraint(["node_id"], ["pipeline_nodes.id"]),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint("event_id"),
        )
    _ensure_index(
        inspector,
        "sensor_readings",
        "ix_readings_node_observed_seq",
        ["node_id", "observed_at", "sequence_no"],
    )
    _ensure_index(
        inspector,
        "sensor_readings",
        "ix_readings_observed_seq",
        ["observed_at", "sequence_no"],
    )

    if "incidents" not in existing_tables:
        op.create_table(
            "incidents",
            sa.Column("id", sa.String(length=64), nullable=False),
            sa.Column("external_id", sa.String(length=128), nullable=True),
            sa.Column("node_id", sa.String(length=64), nullable=False),
            sa.Column("edge_id", sa.String(length=64), nullable=True),
            sa.Column("ward_id", sa.String(length=64), nullable=False),
            sa.Column("title", sa.String(length=200), nullable=False),
            sa.Column("severity", sa.String(length=32), nullable=False),
            sa.Column("status", sa.String(length=32), nullable=False),
            sa.Column("leak_likelihood", sa.Float(), nullable=False),
            sa.Column("estimated_loss_lph", sa.Float(), nullable=False),
            sa.Column("human_impact_score", sa.Float(), nullable=False),
            sa.Column("affected_population", sa.Integer(), nullable=False),
            sa.Column("started_at", sa.String(length=32), nullable=False),
            sa.Column("updated_at", sa.String(length=32), nullable=False),
            sa.Column("resolved_at", sa.String(length=32), nullable=True),
            sa.Column("data_source", sa.String(length=64), nullable=False),
            sa.ForeignKeyConstraint(["edge_id"], ["pipeline_edges.id"]),
            sa.ForeignKeyConstraint(["node_id"], ["pipeline_nodes.id"]),
            sa.ForeignKeyConstraint(["ward_id"], ["wards.id"]),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint("external_id"),
        )
    _ensure_index(
        inspector,
        "incidents",
        "ix_incidents_status_severity",
        ["status", "severity"],
    )

    if "incident_history" not in existing_tables:
        op.create_table(
            "incident_history",
            sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
            sa.Column("incident_id", sa.String(length=64), nullable=False),
            sa.Column("event_type", sa.String(length=64), nullable=False),
            sa.Column("status", sa.String(length=32), nullable=False),
            sa.Column("severity", sa.String(length=32), nullable=False),
            sa.Column("notes", sa.Text(), nullable=False),
            sa.Column("observed_at", sa.String(length=32), nullable=False),
            sa.Column("actor", sa.String(length=64), nullable=False),
            sa.Column("source", sa.String(length=64), nullable=False),
            sa.ForeignKeyConstraint(["incident_id"], ["incidents.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
    _ensure_index(
        inspector,
        "incident_history",
        "ix_incident_history_incident_id",
        ["incident_id"],
    )

    if "incident_priorities" not in existing_tables:
        op.create_table(
            "incident_priorities",
            sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
            sa.Column("incident_id", sa.String(length=64), nullable=False),
            sa.Column("priority_score", sa.Float(), nullable=False),
            sa.Column("priority_rank", sa.Integer(), nullable=False),
            sa.Column("scoring_model", sa.String(length=64), nullable=False),
            sa.Column("equity_breakdown_json", sa.Text(), nullable=False),
            sa.Column("rationale", sa.Text(), nullable=False),
            sa.Column("comparison_methods_json", sa.Text(), nullable=False),
            sa.Column("computed_at", sa.String(length=32), nullable=False),
            sa.Column("data_source", sa.String(length=64), nullable=False),
            sa.ForeignKeyConstraint(["incident_id"], ["incidents.id"]),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint("incident_id"),
        )

    if "repair_recommendations" not in existing_tables:
        op.create_table(
            "repair_recommendations",
            sa.Column("id", sa.String(length=64), nullable=False),
            sa.Column("incident_id", sa.String(length=64), nullable=False),
            sa.Column("team_id", sa.String(length=64), nullable=False),
            sa.Column("team_name", sa.String(length=128), nullable=False),
            sa.Column("specialty", sa.String(length=128), nullable=False),
            sa.Column("availability_status", sa.String(length=32), nullable=False),
            sa.Column("skill_match_score", sa.Float(), nullable=False),
            sa.Column("distance_km", sa.Float(), nullable=False),
            sa.Column("estimated_eta_min", sa.Integer(), nullable=False),
            sa.Column("rationale", sa.Text(), nullable=False),
            sa.Column("advisory_only", sa.Boolean(), nullable=False),
            sa.Column("created_at", sa.String(length=32), nullable=False),
            sa.Column("data_source", sa.String(length=64), nullable=False),
            sa.ForeignKeyConstraint(["incident_id"], ["incidents.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
    _ensure_index(
        inspector,
        "repair_recommendations",
        "ix_repair_recommendations_incident_id",
        ["incident_id"],
    )

    if "sync_inbox_dedup" not in existing_tables:
        op.create_table(
            "sync_inbox_dedup",
            sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
            sa.Column("event_id", sa.String(length=128), nullable=False),
            sa.Column("idempotency_key", sa.String(length=128), nullable=False),
            sa.Column("event_type", sa.String(length=64), nullable=False),
            sa.Column("payload_hash", sa.String(length=64), nullable=False),
            sa.Column("observed_at", sa.String(length=32), nullable=False),
            sa.Column("received_at", sa.String(length=32), nullable=False),
            sa.Column("outcome", sa.String(length=32), nullable=False),
            sa.Column("error_message", sa.Text(), nullable=True),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint("event_id"),
            sa.UniqueConstraint("idempotency_key"),
        )

    if "sync_outbox" not in existing_tables:
        op.create_table(
            "sync_outbox",
            sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
            sa.Column("event_id", sa.String(length=128), nullable=False),
            sa.Column("event_type", sa.String(length=64), nullable=False),
            sa.Column("payload_json", sa.Text(), nullable=False),
            sa.Column("status", sa.String(length=32), nullable=False),
            sa.Column("attempts", sa.Integer(), nullable=False),
            sa.Column("next_retry_at", sa.String(length=32), nullable=True),
            sa.Column("last_error", sa.Text(), nullable=True),
            sa.Column("created_at", sa.String(length=32), nullable=False),
            sa.Column("synced_at", sa.String(length=32), nullable=True),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint("event_id"),
        )
    _ensure_index(
        inspector,
        "sync_outbox",
        "ix_sync_outbox_status_created",
        ["status", "created_at"],
    )

    if "sync_batches" not in existing_tables:
        op.create_table(
            "sync_batches",
            sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
            sa.Column("batch_id", sa.String(length=64), nullable=False),
            sa.Column("client_id", sa.String(length=128), nullable=False),
            sa.Column("direction", sa.String(length=32), nullable=False),
            sa.Column("accepted_count", sa.Integer(), nullable=False),
            sa.Column("deduplicated_count", sa.Integer(), nullable=False),
            sa.Column("rejected_count", sa.Integer(), nullable=False),
            sa.Column("started_at", sa.String(length=32), nullable=False),
            sa.Column("completed_at", sa.String(length=32), nullable=False),
            sa.Column("status", sa.String(length=32), nullable=False),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint("batch_id"),
        )

    if "sync_state" not in existing_tables:
        op.create_table(
            "sync_state",
            sa.Column("key", sa.String(length=32), nullable=False),
            sa.Column("connectivity_mode", sa.String(length=32), nullable=False),
            sa.Column("last_successful_sync_at", sa.String(length=32), nullable=True),
            sa.Column("last_sync_error", sa.Text(), nullable=True),
            sa.Column("pending_events_count", sa.Integer(), nullable=False),
            sa.Column("updated_at", sa.String(length=32), nullable=False),
            sa.PrimaryKeyConstraint("key"),
        )

    if "users" not in existing_tables:
        op.create_table(
            "users",
            sa.Column("id", sa.String(length=64), nullable=False),
            sa.Column("employee_id", sa.String(length=32), nullable=False),
            sa.Column("email", sa.String(length=128), nullable=False),
            sa.Column("full_name", sa.String(length=128), nullable=False),
            sa.Column("role", sa.String(length=32), nullable=False),
            sa.Column("assigned_ward_id", sa.String(length=64), nullable=True),
            sa.Column("assigned_team_id", sa.String(length=64), nullable=True),
            sa.Column("password_hash", sa.String(length=256), nullable=False),
            sa.Column("is_active", sa.Boolean(), nullable=False),
            sa.Column("is_demo", sa.Boolean(), nullable=False),
            sa.Column("created_at", sa.String(length=32), nullable=False),
            sa.Column("last_login_at", sa.String(length=32), nullable=True),
            sa.PrimaryKeyConstraint("id"),
        )
    _ensure_index(inspector, "users", "ix_users_email", ["email"], unique=True)
    _ensure_index(inspector, "users", "ix_users_employee_id", ["employee_id"], unique=True)
    _ensure_index(inspector, "users", "ix_users_role", ["role"])

    if "auth_sessions" not in existing_tables:
        op.create_table(
            "auth_sessions",
            sa.Column("id", sa.String(length=64), nullable=False),
            sa.Column("token_hash", sa.String(length=64), nullable=False),
            sa.Column("user_id", sa.String(length=64), nullable=False),
            sa.Column("remember_me", sa.Boolean(), nullable=False),
            sa.Column("expires_at", sa.String(length=32), nullable=False),
            sa.Column("revoked_at", sa.String(length=32), nullable=True),
            sa.Column("created_at", sa.String(length=32), nullable=False),
            sa.Column("last_seen_at", sa.String(length=32), nullable=False),
            sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
    _ensure_index(inspector, "auth_sessions", "ix_auth_sessions_token_hash", ["token_hash"], unique=True)
    _ensure_index(inspector, "auth_sessions", "ix_auth_sessions_user_id", ["user_id"])

    if "password_reset_tokens" not in existing_tables:
        op.create_table(
            "password_reset_tokens",
            sa.Column("id", sa.String(length=64), nullable=False),
            sa.Column("token_hash", sa.String(length=64), nullable=False),
            sa.Column("user_id", sa.String(length=64), nullable=False),
            sa.Column("expires_at", sa.String(length=32), nullable=False),
            sa.Column("used_at", sa.String(length=32), nullable=True),
            sa.Column("created_at", sa.String(length=32), nullable=False),
            sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
    _ensure_index(
        inspector,
        "password_reset_tokens",
        "ix_password_reset_tokens_token_hash",
        ["token_hash"],
        unique=True,
    )
    _ensure_index(
        inspector,
        "password_reset_tokens",
        "ix_password_reset_tokens_user_id",
        ["user_id"],
    )


def downgrade() -> None:
    """Drop all AquaSentinel tables in reverse foreign-key dependency order."""
    op.drop_index("ix_password_reset_tokens_user_id", table_name="password_reset_tokens")
    op.drop_index("ix_password_reset_tokens_token_hash", table_name="password_reset_tokens")
    op.drop_table("password_reset_tokens")

    op.drop_index("ix_auth_sessions_user_id", table_name="auth_sessions")
    op.drop_index("ix_auth_sessions_token_hash", table_name="auth_sessions")
    op.drop_table("auth_sessions")

    op.drop_index("ix_users_role", table_name="users")
    op.drop_index("ix_users_employee_id", table_name="users")
    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")

    op.drop_table("sync_state")
    op.drop_table("sync_batches")

    op.drop_index("ix_sync_outbox_status_created", table_name="sync_outbox")
    op.drop_table("sync_outbox")

    op.drop_table("sync_inbox_dedup")

    op.drop_index("ix_repair_recommendations_incident_id", table_name="repair_recommendations")
    op.drop_table("repair_recommendations")

    op.drop_table("incident_priorities")

    op.drop_index("ix_incident_history_incident_id", table_name="incident_history")
    op.drop_table("incident_history")

    op.drop_index("ix_incidents_status_severity", table_name="incidents")
    op.drop_table("incidents")

    op.drop_index("ix_readings_observed_seq", table_name="sensor_readings")
    op.drop_index("ix_readings_node_observed_seq", table_name="sensor_readings")
    op.drop_table("sensor_readings")

    op.drop_table("pipeline_edges")

    op.drop_index("ix_pipeline_nodes_ward_id", table_name="pipeline_nodes")
    op.drop_table("pipeline_nodes")

    op.drop_table("wards")
