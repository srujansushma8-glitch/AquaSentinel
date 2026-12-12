"""SQLAlchemy ORM models for AquaSentinel telemetry, incidents, priorities, and offline sync."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import (
    Boolean,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    TypeDecorator,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base


class UTCDateTime(TypeDecorator[datetime]):
    """Persist timezone-aware UTC datetimes as fixed-width ISO-8601 Z strings."""

    impl = String(32)
    cache_ok = True

    def process_bind_param(self, value: datetime | str | None, dialect: Any) -> str | None:
        if value is None:
            return None
        if isinstance(value, str):
            dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
        else:
            dt = value
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        dt_utc = dt.astimezone(timezone.utc)
        return dt_utc.strftime("%Y-%m-%dT%H:%M:%S.") + f"{dt_utc.microsecond // 1000:03d}Z"

    def process_result_value(self, value: str | None, dialect: Any) -> datetime | None:
        if value is None:
            return None
        dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return dt.astimezone(timezone.utc)


class Ward(Base):
    """Municipal ward metadata, vulnerability profile, and map boundary GeoJSON."""

    __tablename__ = "wards"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    population: Mapped[int] = mapped_column(Integer, nullable=False)
    vulnerability_index: Mapped[float] = mapped_column(Float, nullable=False)
    critical_facilities_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    centroid_lat: Mapped[float] = mapped_column(Float, nullable=False)
    centroid_lng: Mapped[float] = mapped_column(Float, nullable=False)
    boundary_geojson_json: Mapped[str] = mapped_column(Text, nullable=False)

    nodes: Mapped[list[PipelineNode]] = relationship(back_populates="ward")
    incidents: Mapped[list[Incident]] = relationship(back_populates="ward")


class PipelineNode(Base):
    """Virtual pipeline junction, reservoir, pump, valve, or sensor node."""

    __tablename__ = "pipeline_nodes"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    node_type: Mapped[str] = mapped_column(String(32), nullable=False)
    ward_id: Mapped[str] = mapped_column(ForeignKey("wards.id"), nullable=False, index=True)
    lat: Mapped[float] = mapped_column(Float, nullable=False)
    lng: Mapped[float] = mapped_column(Float, nullable=False)
    elevation_m: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    sensor_status: Mapped[str] = mapped_column(String(32), nullable=False, default="online")
    last_seen_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    metadata_json: Mapped[str] = mapped_column(Text, nullable=False, default="{}")

    ward: Mapped[Ward] = relationship(back_populates="nodes")
    readings: Mapped[list[SensorReading]] = relationship(back_populates="node")
    incidents: Mapped[list[Incident]] = relationship(back_populates="node")


class PipelineEdge(Base):
    """Directed pipe segment connecting two pipeline nodes."""

    __tablename__ = "pipeline_edges"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    from_node_id: Mapped[str] = mapped_column(ForeignKey("pipeline_nodes.id"), nullable=False)
    to_node_id: Mapped[str] = mapped_column(ForeignKey("pipeline_nodes.id"), nullable=False)
    diameter_mm: Mapped[int] = mapped_column(Integer, nullable=False)
    material: Mapped[str] = mapped_column(String(64), nullable=False)
    length_m: Mapped[float] = mapped_column(Float, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="normal")


class SensorReading(Base):
    """Chronological flow and pressure reading from a monitored pipeline node."""

    __tablename__ = "sensor_readings"
    __table_args__ = (
        Index("ix_readings_node_observed_seq", "node_id", "observed_at", "sequence_no"),
        Index("ix_readings_observed_seq", "observed_at", "sequence_no"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    event_id: Mapped[str] = mapped_column(String(128), unique=True, nullable=False)
    node_id: Mapped[str] = mapped_column(ForeignKey("pipeline_nodes.id"), nullable=False)
    flow_lps: Mapped[float] = mapped_column(Float, nullable=False)
    pressure_bar: Mapped[float] = mapped_column(Float, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False)
    is_abnormal: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    anomaly_reason: Mapped[str | None] = mapped_column(String(256), nullable=True)
    observed_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    sequence_no: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    ingested_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    data_source: Mapped[str] = mapped_column(String(64), nullable=False, default="mock_adapter")

    node: Mapped[PipelineNode] = relationship(back_populates="readings")


class Incident(Base):
    """Suspected or confirmed water leak incident."""

    __tablename__ = "incidents"
    __table_args__ = (Index("ix_incidents_status_severity", "status", "severity"),)

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    external_id: Mapped[str | None] = mapped_column(String(128), unique=True, nullable=True)
    node_id: Mapped[str] = mapped_column(ForeignKey("pipeline_nodes.id"), nullable=False)
    edge_id: Mapped[str | None] = mapped_column(ForeignKey("pipeline_edges.id"), nullable=True)
    ward_id: Mapped[str] = mapped_column(ForeignKey("wards.id"), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    severity: Mapped[str] = mapped_column(String(32), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="active")
    leak_likelihood: Mapped[float] = mapped_column(Float, nullable=False)
    estimated_loss_lph: Mapped[float] = mapped_column(Float, nullable=False)
    human_impact_score: Mapped[float] = mapped_column(Float, nullable=False)
    affected_population: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    started_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    resolved_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    data_source: Mapped[str] = mapped_column(String(64), nullable=False, default="mock_adapter")

    node: Mapped[PipelineNode] = relationship(back_populates="incidents")
    ward: Mapped[Ward] = relationship(back_populates="incidents")
    priority: Mapped[IncidentPriority | None] = relationship(
        back_populates="incident", uselist=False, cascade="all, delete-orphan"
    )
    history: Mapped[list[IncidentHistory]] = relationship(
        back_populates="incident", cascade="all, delete-orphan"
    )
    recommendations: Mapped[list[RepairRecommendation]] = relationship(
        back_populates="incident", cascade="all, delete-orphan"
    )


class IncidentHistory(Base):
    """Audit log tracking status, severity, and acknowledgment transitions."""

    __tablename__ = "incident_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    incident_id: Mapped[str] = mapped_column(ForeignKey("incidents.id"), nullable=False, index=True)
    event_type: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False)
    severity: Mapped[str] = mapped_column(String(32), nullable=False)
    notes: Mapped[str] = mapped_column(Text, nullable=False, default="")
    observed_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    actor: Mapped[str] = mapped_column(String(64), nullable=False, default="system")
    source: Mapped[str] = mapped_column(String(64), nullable=False, default="mock_adapter")

    incident: Mapped[Incident] = relationship(back_populates="history")


class IncidentPriority(Base):
    """Prioritization output persisted verbatim from Srujan's intelligence engine."""

    __tablename__ = "incident_priorities"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    incident_id: Mapped[str] = mapped_column(
        ForeignKey("incidents.id"), unique=True, nullable=False
    )
    priority_score: Mapped[float] = mapped_column(Float, nullable=False)
    priority_rank: Mapped[int] = mapped_column(Integer, nullable=False)
    scoring_model: Mapped[str] = mapped_column(String(64), nullable=False)
    equity_breakdown_json: Mapped[str] = mapped_column(Text, nullable=False)
    rationale: Mapped[str] = mapped_column(Text, nullable=False)
    comparison_methods_json: Mapped[str] = mapped_column(Text, nullable=False)
    computed_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    data_source: Mapped[str] = mapped_column(String(64), nullable=False, default="mock_adapter")

    incident: Mapped[Incident] = relationship(back_populates="priority")


class RepairRecommendation(Base):
    """Advisory repair crew recommendation (non-dispatched planning output)."""

    __tablename__ = "repair_recommendations"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    incident_id: Mapped[str] = mapped_column(ForeignKey("incidents.id"), nullable=False, index=True)
    team_id: Mapped[str] = mapped_column(String(64), nullable=False)
    team_name: Mapped[str] = mapped_column(String(128), nullable=False)
    specialty: Mapped[str] = mapped_column(String(128), nullable=False)
    availability_status: Mapped[str] = mapped_column(String(32), nullable=False)
    skill_match_score: Mapped[float] = mapped_column(Float, nullable=False)
    distance_km: Mapped[float] = mapped_column(Float, nullable=False)
    estimated_eta_min: Mapped[int] = mapped_column(Integer, nullable=False)
    rationale: Mapped[str] = mapped_column(Text, nullable=False)
    advisory_only: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    data_source: Mapped[str] = mapped_column(String(64), nullable=False, default="mock_adapter")

    incident: Mapped[Incident] = relationship(back_populates="recommendations")


class SyncInboxDedup(Base):
    """Idempotency ledger preventing duplicate replay ingestion."""

    __tablename__ = "sync_inbox_dedup"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    event_id: Mapped[str] = mapped_column(String(128), unique=True, nullable=False)
    idempotency_key: Mapped[str] = mapped_column(String(128), unique=True, nullable=False)
    event_type: Mapped[str] = mapped_column(String(64), nullable=False)
    payload_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    observed_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    received_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    outcome: Mapped[str] = mapped_column(String(32), nullable=False)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)


class SyncOutbox(Base):
    """Outbound sync buffer retaining events generated or queued while disconnected."""

    __tablename__ = "sync_outbox"
    __table_args__ = (Index("ix_sync_outbox_status_created", "status", "created_at"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    event_id: Mapped[str] = mapped_column(String(128), unique=True, nullable=False)
    event_type: Mapped[str] = mapped_column(String(64), nullable=False)
    payload_json: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="pending")
    attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    next_retry_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    last_error: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    synced_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)


class SyncBatch(Base):
    """Audit log of synchronization sessions executed via POST /api/sync."""

    __tablename__ = "sync_batches"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    batch_id: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    client_id: Mapped[str] = mapped_column(String(128), nullable=False)
    direction: Mapped[str] = mapped_column(String(32), nullable=False)
    accepted_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    deduplicated_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    rejected_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    started_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    completed_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False)


class SyncState(Base):
    """Singleton state table tracking connectivity mode, last sync, and pending counts."""

    __tablename__ = "sync_state"

    key: Mapped[str] = mapped_column(String(32), primary_key=True)
    connectivity_mode: Mapped[str] = mapped_column(String(32), nullable=False, default="online")
    last_successful_sync_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    last_sync_error: Mapped[str | None] = mapped_column(Text, nullable=True)
    pending_events_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    updated_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)


class User(Base):
    """Role-based AquaSentinel operator or engineer account."""

    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    employee_id: Mapped[str] = mapped_column(String(32), unique=True, nullable=False, index=True)
    email: Mapped[str] = mapped_column(String(128), unique=True, nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(128), nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    assigned_ward_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    assigned_team_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    password_hash: Mapped[str] = mapped_column(String(256), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    is_demo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    last_login_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)

    sessions: Mapped[list[AuthSession]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )


class AuthSession(Base):
    """Persistent server-side session token ledger (SHA-256 token hash only)."""

    __tablename__ = "auth_sessions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    remember_me: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    expires_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    revoked_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    last_seen_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)

    user: Mapped[User] = relationship(back_populates="sessions")


class PasswordResetToken(Base):
    """Single-use expiring password reset token ledger."""

    __tablename__ = "password_reset_tokens"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    expires_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    used_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
