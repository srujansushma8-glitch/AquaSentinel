"""Startup seed service loading the active SimulationAdapter if SQLite is empty."""

from __future__ import annotations

import json

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.adapters.base import SimulationAdapter
from app.adapters.mock_adapter import MockSimulationAdapter
from app.adapters.srujan_adapter import SrujanEngineAdapter
from app.core.config import Settings
from app.core.security import hash_password
from app.db.models import (
    Incident,
    IncidentHistory,
    IncidentPriority,
    PipelineEdge,
    PipelineNode,
    RepairRecommendation,
    SensorReading,
    SyncState,
    User,
    Ward,
)
from app.schemas.common import utc_now


def resolve_adapter(settings: Settings) -> SimulationAdapter:
    """Return the configured simulation adapter without silently falling back on misconfig."""
    if settings.data_source == "srujan_engine":
        return SrujanEngineAdapter(settings)
    return MockSimulationAdapter()


def seed_database_if_empty(db: Session, settings: Settings) -> bool:
    """Populate SQLite on initial boot and ensure global sync_state row exists."""
    now = utc_now()
    sync_state = db.get(SyncState, "global")
    if sync_state is None:
        db.add(
            SyncState(
                key="global",
                connectivity_mode="online",
                last_successful_sync_at=now,
                last_sync_error=None,
                pending_events_count=0,
                updated_at=now,
            )
        )
        db.commit()

    seed_auth_users_if_empty(db, settings)

    existing_wards = db.scalar(select(func.count(Ward.id))) or 0
    if existing_wards > 0:
        return False

    adapter = resolve_adapter(settings)
    snapshot = adapter.load_initial_snapshot()

    for w in snapshot.wards:
        db.add(
            Ward(
                id=w["id"],
                code=w["code"],
                name=w["name"],
                population=w["population"],
                vulnerability_index=w["vulnerability_index"],
                critical_facilities_count=w["critical_facilities_count"],
                centroid_lat=w["centroid_lat"],
                centroid_lng=w["centroid_lng"],
                boundary_geojson_json=json.dumps(w["boundary_geojson"]),
            )
        )
    db.flush()

    for n in snapshot.nodes:
        db.add(
            PipelineNode(
                id=n["id"],
                name=n["name"],
                node_type=n["node_type"],
                ward_id=n["ward_id"],
                lat=n["lat"],
                lng=n["lng"],
                elevation_m=n["elevation_m"],
                sensor_status=n["sensor_status"],
                last_seen_at=n["last_seen_at"],
                metadata_json=json.dumps(n.get("metadata", {})),
            )
        )
    db.flush()

    for e in snapshot.edges:
        db.add(
            PipelineEdge(
                id=e["id"],
                from_node_id=e["from_node_id"],
                to_node_id=e["to_node_id"],
                diameter_mm=e["diameter_mm"],
                material=e["material"],
                length_m=e["length_m"],
                status=e["status"],
            )
        )
    db.flush()

    for r in snapshot.readings:
        db.add(
            SensorReading(
                event_id=r["event_id"],
                node_id=r["node_id"],
                flow_lps=r["flow_lps"],
                pressure_bar=r["pressure_bar"],
                status=r["status"],
                is_abnormal=r["is_abnormal"],
                anomaly_reason=r.get("anomaly_reason"),
                observed_at=r["observed_at"],
                sequence_no=r.get("sequence_no", 0),
                ingested_at=r["ingested_at"],
                data_source=r.get("data_source", snapshot.data_source),
            )
        )

    for inc in snapshot.incidents:
        db.add(
            Incident(
                id=inc["id"],
                external_id=inc.get("external_id"),
                node_id=inc["node_id"],
                edge_id=inc.get("edge_id"),
                ward_id=inc["ward_id"],
                title=inc["title"],
                severity=inc["severity"],
                status=inc["status"],
                leak_likelihood=inc["leak_likelihood"],
                estimated_loss_lph=inc["estimated_loss_lph"],
                human_impact_score=inc["human_impact_score"],
                affected_population=inc["affected_population"],
                started_at=inc["started_at"],
                updated_at=inc["updated_at"],
                resolved_at=inc.get("resolved_at"),
                data_source=inc.get("data_source", snapshot.data_source),
            )
        )
    db.flush()

    for hist in snapshot.incident_history:
        db.add(
            IncidentHistory(
                incident_id=hist["incident_id"],
                event_type=hist["event_type"],
                status=hist["status"],
                severity=hist["severity"],
                notes=hist["notes"],
                observed_at=hist["observed_at"],
                actor=hist["actor"],
                source=hist.get("source", snapshot.data_source),
            )
        )

    for p in snapshot.priorities:
        db.add(
            IncidentPriority(
                incident_id=p["incident_id"],
                priority_score=p["priority_score"],
                priority_rank=p["priority_rank"],
                scoring_model=p["scoring_model"],
                equity_breakdown_json=json.dumps(p["equity_breakdown"]),
                rationale=p["rationale"],
                comparison_methods_json=json.dumps(p["comparison_methods"]),
                computed_at=p["computed_at"],
                data_source=p.get("data_source", snapshot.data_source),
            )
        )

    for rec in snapshot.recommendations:
        db.add(
            RepairRecommendation(
                id=rec["id"],
                incident_id=rec["incident_id"],
                team_id=rec["team_id"],
                team_name=rec["team_name"],
                specialty=rec["specialty"],
                availability_status=rec["availability_status"],
                skill_match_score=rec["skill_match_score"],
                distance_km=rec["distance_km"],
                estimated_eta_min=rec["estimated_eta_min"],
                rationale=rec["rationale"],
                advisory_only=True,
                created_at=rec["created_at"],
                data_source=rec.get("data_source", snapshot.data_source),
            )
        )

    db.commit()
    return True


def seed_auth_users_if_empty(db: Session, settings: Settings) -> None:
    """Seed the four simulated RBAC demo accounts when the users table is empty."""
    existing_users = db.scalar(select(func.count(User.id))) or 0
    if existing_users > 0:
        return

    now = utc_now()
    demo_users = [
        User(
            id="usr-admin-01",
            employee_id="AS-ADM-001",
            email="admin@aquasentinel.demo",
            full_name="System Administrator (Demo)",
            role="system_admin",
            assigned_ward_id=None,
            assigned_team_id=None,
            password_hash=hash_password(settings.demo_admin_password),
            is_active=True,
            is_demo=True,
            created_at=now,
            last_login_at=None,
        ),
        User(
            id="usr-city-01",
            employee_id="AS-ENG-010",
            email="city.eng@aquasentinel.demo",
            full_name="City Engineer (Demo)",
            role="city_engineer",
            assigned_ward_id=None,
            assigned_team_id=None,
            password_hash=hash_password(settings.demo_city_password),
            is_active=True,
            is_demo=True,
            created_at=now,
            last_login_at=None,
        ),
        User(
            id="usr-ward-02",
            employee_id="AS-WRD-002",
            email="ward.eng@aquasentinel.demo",
            full_name="Ward 2 Engineer (Demo)",
            role="ward_engineer",
            assigned_ward_id="ward-02",
            assigned_team_id=None,
            password_hash=hash_password(settings.demo_ward_password),
            is_active=True,
            is_demo=True,
            created_at=now,
            last_login_at=None,
        ),
        User(
            id="usr-crew-bravo",
            employee_id="AS-CRW-104",
            email="crew.bravo@aquasentinel.demo",
            full_name="Crew Bravo Lead (Demo)",
            role="field_crew",
            assigned_ward_id="ward-02",
            assigned_team_id="team-bravo",
            password_hash=hash_password(settings.demo_crew_password),
            is_active=True,
            is_demo=True,
            created_at=now,
            last_login_at=None,
        ),
    ]
    db.add_all(demo_users)
    db.commit()
