"""Clearly labeled temporary mock adapter used until Srujan's engine is integrated.

All records emitted by this module are tagged with ``data_source = "mock_adapter"``
and serve static benchmark priority outputs without implementing independent scoring
formulas in the backend.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

from app.adapters.base import SimulationSnapshot


def _iso_offset(anchor: datetime, minutes: int) -> datetime:
    return (anchor + timedelta(minutes=minutes)).astimezone(timezone.utc)


class MockSimulationAdapter:
    """Deterministic water distribution network fixture for pre-integration development."""

    source_name = "mock_adapter"

    def load_initial_snapshot(self) -> SimulationSnapshot:
        """Generate consistent multi-ward topology, readings, incidents, and priorities."""
        now = datetime.now(timezone.utc).replace(second=0, microsecond=0)

        wards: list[dict[str, Any]] = [
            {
                "id": "ward-01",
                "code": "W-01",
                "name": "Indiranagar Central",
                "population": 68400,
                "vulnerability_index": 0.72,
                "critical_facilities_count": 6,
                "centroid_lat": 12.9784,
                "centroid_lng": 77.6408,
                "boundary_geojson": {
                    "type": "Polygon",
                    "coordinates": [
                        [
                            [77.630, 12.970],
                            [77.652, 12.970],
                            [77.652, 12.987],
                            [77.630, 12.987],
                            [77.630, 12.970],
                        ]
                    ],
                },
            },
            {
                "id": "ward-02",
                "code": "W-02",
                "name": "Shivajinagar Core",
                "population": 82100,
                "vulnerability_index": 0.86,
                "critical_facilities_count": 9,
                "centroid_lat": 12.9857,
                "centroid_lng": 77.6057,
                "boundary_geojson": {
                    "type": "Polygon",
                    "coordinates": [
                        [
                            [77.595, 12.977],
                            [77.618, 12.977],
                            [77.618, 12.995],
                            [77.595, 12.995],
                            [77.595, 12.977],
                        ]
                    ],
                },
            },
            {
                "id": "ward-03",
                "code": "W-03",
                "name": "Koramangala South",
                "population": 74500,
                "vulnerability_index": 0.58,
                "critical_facilities_count": 5,
                "centroid_lat": 12.9352,
                "centroid_lng": 77.6245,
                "boundary_geojson": {
                    "type": "Polygon",
                    "coordinates": [
                        [
                            [77.613, 12.926],
                            [77.637, 12.926],
                            [77.637, 12.944],
                            [77.613, 12.944],
                            [77.613, 12.926],
                        ]
                    ],
                },
            },
            {
                "id": "ward-04",
                "code": "W-04",
                "name": "Jayanagar East",
                "population": 61900,
                "vulnerability_index": 0.64,
                "critical_facilities_count": 7,
                "centroid_lat": 12.9298,
                "centroid_lng": 77.5892,
                "boundary_geojson": {
                    "type": "Polygon",
                    "coordinates": [
                        [
                            [77.577, 12.921],
                            [77.601, 12.921],
                            [77.601, 12.939],
                            [77.577, 12.939],
                            [77.577, 12.921],
                        ]
                    ],
                },
            },
            {
                "id": "ward-05",
                "code": "W-05",
                "name": "Ulsoor Basin",
                "population": 54200,
                "vulnerability_index": 0.49,
                "critical_facilities_count": 4,
                "centroid_lat": 12.9817,
                "centroid_lng": 77.6209,
                "boundary_geojson": {
                    "type": "Polygon",
                    "coordinates": [
                        [
                            [77.618, 12.971],
                            [77.630, 12.971],
                            [77.630, 12.991],
                            [77.618, 12.991],
                            [77.618, 12.971],
                        ]
                    ],
                },
            },
        ]

        nodes: list[dict[str, Any]] = [
            {
                "id": "node-101",
                "name": "Central Intake Reservoir R1",
                "node_type": "reservoir",
                "ward_id": "ward-05",
                "lat": 12.9868,
                "lng": 77.6242,
                "elevation_m": 928.0,
                "sensor_status": "online",
                "last_seen_at": _iso_offset(now, -2),
            },
            {
                "id": "node-102",
                "name": "Ulsoor Booster Station P2",
                "node_type": "pump",
                "ward_id": "ward-05",
                "lat": 12.9788,
                "lng": 77.6224,
                "elevation_m": 921.4,
                "sensor_status": "online",
                "last_seen_at": _iso_offset(now, -2),
            },
            {
                "id": "node-103",
                "name": "Indiranagar West Valve V3",
                "node_type": "valve",
                "ward_id": "ward-01",
                "lat": 12.9810,
                "lng": 77.6345,
                "elevation_m": 917.2,
                "sensor_status": "online",
                "last_seen_at": _iso_offset(now, -2),
            },
            {
                "id": "node-104",
                "name": "Main Trunk Junction B4",
                "node_type": "sensor",
                "ward_id": "ward-01",
                "lat": 12.9792,
                "lng": 77.6415,
                "elevation_m": 912.5,
                "sensor_status": "online",
                "last_seen_at": _iso_offset(now, -1),
            },
            {
                "id": "node-105",
                "name": "Indiranagar East Lateral S5",
                "node_type": "sensor",
                "ward_id": "ward-01",
                "lat": 12.9746,
                "lng": 77.6481,
                "elevation_m": 909.0,
                "sensor_status": "online",
                "last_seen_at": _iso_offset(now, -3),
            },
            {
                "id": "node-201",
                "name": "Shivajinagar Hospital Feeder S6",
                "node_type": "sensor",
                "ward_id": "ward-02",
                "lat": 12.9892,
                "lng": 77.6032,
                "elevation_m": 922.1,
                "sensor_status": "online",
                "last_seen_at": _iso_offset(now, -1),
            },
            {
                "id": "node-202",
                "name": "Shivajinagar Market Junction J7",
                "node_type": "junction",
                "ward_id": "ward-02",
                "lat": 12.9834,
                "lng": 77.6098,
                "elevation_m": 918.7,
                "sensor_status": "degraded",
                "last_seen_at": _iso_offset(now, -12),
            },
            {
                "id": "node-203",
                "name": "Shivajinagar West Gate V8",
                "node_type": "valve",
                "ward_id": "ward-02",
                "lat": 12.9802,
                "lng": 77.5994,
                "elevation_m": 916.0,
                "sensor_status": "online",
                "last_seen_at": _iso_offset(now, -2),
            },
            {
                "id": "node-301",
                "name": "Koramangala Trunk Hub S9",
                "node_type": "sensor",
                "ward_id": "ward-03",
                "lat": 12.9401,
                "lng": 77.6285,
                "elevation_m": 904.6,
                "sensor_status": "online",
                "last_seen_at": _iso_offset(now, -2),
            },
            {
                "id": "node-302",
                "name": "Koramangala 4th Block Valve V10",
                "node_type": "valve",
                "ward_id": "ward-03",
                "lat": 12.9324,
                "lng": 77.6228,
                "elevation_m": 901.2,
                "sensor_status": "online",
                "last_seen_at": _iso_offset(now, -4),
            },
            {
                "id": "node-401",
                "name": "Jayanagar East Feeder S11",
                "node_type": "sensor",
                "ward_id": "ward-04",
                "lat": 12.9338,
                "lng": 77.5941,
                "elevation_m": 908.3,
                "sensor_status": "online",
                "last_seen_at": _iso_offset(now, -2),
            },
            {
                "id": "node-402",
                "name": "Jayanagar South Tank J12",
                "node_type": "junction",
                "ward_id": "ward-04",
                "lat": 12.9261,
                "lng": 77.5844,
                "elevation_m": 905.1,
                "sensor_status": "offline",
                "last_seen_at": _iso_offset(now, -55),
            },
        ]

        edges: list[dict[str, Any]] = [
            {"id": "edge-01", "from_node_id": "node-101", "to_node_id": "node-102", "diameter_mm": 600, "material": "ductile_iron", "length_m": 890.0, "status": "normal"},
            {"id": "edge-02", "from_node_id": "node-102", "to_node_id": "node-103", "diameter_mm": 450, "material": "ductile_iron", "length_m": 1340.0, "status": "normal"},
            {"id": "edge-03", "from_node_id": "node-103", "to_node_id": "node-104", "diameter_mm": 450, "material": "ductile_iron", "length_m": 780.0, "status": "suspected_leak"},
            {"id": "edge-04", "from_node_id": "node-104", "to_node_id": "node-105", "diameter_mm": 300, "material": "hdpe", "length_m": 880.0, "status": "normal"},
            {"id": "edge-05", "from_node_id": "node-101", "to_node_id": "node-202", "diameter_mm": 500, "material": "ductile_iron", "length_m": 1610.0, "status": "normal"},
            {"id": "edge-06", "from_node_id": "node-202", "to_node_id": "node-201", "diameter_mm": 350, "material": "cast_iron", "length_m": 960.0, "status": "suspected_leak"},
            {"id": "edge-07", "from_node_id": "node-202", "to_node_id": "node-203", "diameter_mm": 300, "material": "cast_iron", "length_m": 1180.0, "status": "normal"},
            {"id": "edge-08", "from_node_id": "node-102", "to_node_id": "node-301", "diameter_mm": 500, "material": "ductile_iron", "length_m": 4350.0, "status": "normal"},
            {"id": "edge-09", "from_node_id": "node-301", "to_node_id": "node-302", "diameter_mm": 350, "material": "hdpe", "length_m": 1060.0, "status": "suspected_leak"},
            {"id": "edge-10", "from_node_id": "node-302", "to_node_id": "node-401", "diameter_mm": 400, "material": "ductile_iron", "length_m": 3120.0, "status": "normal"},
            {"id": "edge-11", "from_node_id": "node-401", "to_node_id": "node-402", "diameter_mm": 250, "material": "pvc", "length_m": 1350.0, "status": "isolated"},
            {"id": "edge-12", "from_node_id": "node-203", "to_node_id": "node-401", "diameter_mm": 450, "material": "ductile_iron", "length_m": 5180.0, "status": "normal"},
        ]

        # Build 6 time slices across the last 5 hours so analytics charts and reading logs
        # reflect progressive pressure drop on leak nodes vs stable baseline nodes.
        readings: list[dict[str, Any]] = []
        seq = 1
        time_offsets = [-300, -240, -180, -120, -60, -2]

        node_profiles: dict[str, tuple[float, float, str | None]] = {
            "node-101": (185.0, 4.4, None),
            "node-102": (178.0, 4.9, None),
            "node-103": (92.0, 3.8, None),
            "node-104": (43.0, 2.1, "Sudden pressure drop (-36%) with trunk flow divergence"),
            "node-105": (39.0, 3.3, None),
            "node-201": (31.5, 1.85, "Sustained pressure drop feeding critical clinic corridor"),
            "node-202": (64.0, 2.65, "Intermittent acoustic variance & telemetry jitter"),
            "node-203": (58.0, 3.5, None),
            "node-301": (74.0, 2.55, "Night-flow elevation (+22%) above ward baseline"),
            "node-302": (48.0, 3.1, None),
            "node-401": (55.0, 3.45, None),
            "node-402": (0.0, 0.0, "Edge sensor telemetry heartbeat timeout"),
        }

        for idx, offset in enumerate(time_offsets):
            observed_at = _iso_offset(now, offset)
            for node in nodes:
                nid = node["id"]
                base_flow, base_pressure, reason = node_profiles[nid]

                # Simulate gradual onset on leak nodes over the window
                if nid == "node-104":
                    flow = round(68.0 - idx * 5.0, 2)
                    pressure = round(3.35 - idx * 0.25, 2)
                    abnormal = idx >= 2
                    status = "critical" if idx >= 4 else ("warning" if idx >= 2 else "normal")
                elif nid == "node-201":
                    flow = round(46.0 - idx * 2.9, 2)
                    pressure = round(3.15 - idx * 0.26, 2)
                    abnormal = idx >= 3
                    status = "critical" if idx >= 4 else ("warning" if idx >= 3 else "normal")
                elif nid == "node-301":
                    flow = round(61.0 + idx * 2.6, 2)
                    pressure = round(3.25 - idx * 0.14, 2)
                    abnormal = idx >= 4
                    status = "warning" if idx >= 4 else "normal"
                elif nid == "node-202":
                    flow = round(base_flow + (idx % 3 - 1) * 1.4, 2)
                    pressure = round(base_pressure - (idx % 2) * 0.15, 2)
                    abnormal = idx >= 4
                    status = "warning" if idx >= 4 else "normal"
                elif nid == "node-402":
                    if idx >= 4:
                        continue  # Offline for last ~1h
                    flow = 36.2
                    pressure = 3.05
                    abnormal = False
                    status = "normal"
                else:
                    flow = round(base_flow + ((idx % 3) - 1) * 1.8, 2)
                    pressure = round(base_pressure + ((idx % 2) - 0.5) * 0.08, 2)
                    abnormal = False
                    status = "normal"

                readings.append(
                    {
                        "event_id": f"mock-rd-{nid}-{idx:02d}",
                        "node_id": nid,
                        "flow_lps": flow,
                        "pressure_bar": pressure,
                        "status": status,
                        "is_abnormal": abnormal,
                        "anomaly_reason": reason if abnormal else None,
                        "observed_at": observed_at,
                        "sequence_no": seq,
                        "ingested_at": observed_at,
                        "data_source": self.source_name,
                    }
                )
                seq += 1

        incidents: list[dict[str, Any]] = [
            {
                "id": "inc-2026-001",
                "external_id": "srujan-inc-001",
                "node_id": "node-104",
                "edge_id": "edge-03",
                "ward_id": "ward-01",
                "title": "Suspected High-Pressure Trunk Rupture — Junction B4",
                "severity": "critical",
                "status": "active",
                "leak_likelihood": 0.94,
                "estimated_loss_lph": 4850.0,
                "human_impact_score": 89.5,
                "affected_population": 14200,
                "started_at": _iso_offset(now, -165),
                "updated_at": _iso_offset(now, -1),
                "resolved_at": None,
                "data_source": self.source_name,
            },
            {
                "id": "inc-2026-002",
                "external_id": "srujan-inc-002",
                "node_id": "node-201",
                "edge_id": "edge-06",
                "ward_id": "ward-02",
                "title": "Hospital Corridor Feeder Pressure Collapse — S6",
                "severity": "critical",
                "status": "investigating",
                "leak_likelihood": 0.91,
                "estimated_loss_lph": 3420.0,
                "human_impact_score": 95.2,
                "affected_population": 19600,
                "started_at": _iso_offset(now, -110),
                "updated_at": _iso_offset(now, -1),
                "resolved_at": None,
                "data_source": self.source_name,
            },
            {
                "id": "inc-2026-003",
                "external_id": "srujan-inc-003",
                "node_id": "node-301",
                "edge_id": "edge-09",
                "ward_id": "ward-03",
                "title": "Sub-Surface Joint Seepage — Koramangala Hub S9",
                "severity": "high",
                "status": "active",
                "leak_likelihood": 0.78,
                "estimated_loss_lph": 1960.0,
                "human_impact_score": 66.4,
                "affected_population": 7800,
                "started_at": _iso_offset(now, -75),
                "updated_at": _iso_offset(now, -2),
                "resolved_at": None,
                "data_source": self.source_name,
            },
            {
                "id": "inc-2026-004",
                "external_id": "srujan-inc-004",
                "node_id": "node-202",
                "edge_id": "edge-05",
                "ward_id": "ward-02",
                "title": "Valve Seal Micro-Leak & Telemetry Jitter — J7",
                "severity": "medium",
                "status": "acknowledged",
                "leak_likelihood": 0.61,
                "estimated_loss_lph": 840.0,
                "human_impact_score": 58.0,
                "affected_population": 4100,
                "started_at": _iso_offset(now, -230),
                "updated_at": _iso_offset(now, -12),
                "resolved_at": None,
                "data_source": self.source_name,
            },
        ]

        incident_history: list[dict[str, Any]] = [
            {
                "incident_id": "inc-2026-002",
                "event_type": "detected",
                "status": "active",
                "severity": "high",
                "notes": "Initial pressure divergence flagged on Hospital Feeder S6.",
                "observed_at": _iso_offset(now, -110),
                "actor": "simulation_engine",
                "source": self.source_name,
            },
            {
                "incident_id": "inc-2026-002",
                "event_type": "escalated",
                "status": "investigating",
                "severity": "critical",
                "notes": "Equity engine elevated rank #1 due to clinic & high-vulnerability ward exposure.",
                "observed_at": _iso_offset(now, -45),
                "actor": "equity_prioritizer",
                "source": self.source_name,
            },
            {
                "incident_id": "inc-2026-001",
                "event_type": "detected",
                "status": "active",
                "severity": "critical",
                "notes": "450mm trunk line pressure dropped 36% below hydraulic envelope.",
                "observed_at": _iso_offset(now, -165),
                "actor": "simulation_engine",
                "source": self.source_name,
            },
            {
                "incident_id": "inc-2026-003",
                "event_type": "detected",
                "status": "active",
                "severity": "high",
                "notes": "Sustained elevated night-flow ratio detected downstream of node-301.",
                "observed_at": _iso_offset(now, -75),
                "actor": "simulation_engine",
                "source": self.source_name,
            },
            {
                "incident_id": "inc-2026-004",
                "event_type": "acknowledged",
                "status": "acknowledged",
                "severity": "medium",
                "notes": "Queued for acoustic check during scheduled ward valve inspection.",
                "observed_at": _iso_offset(now, -40),
                "actor": "operator_console",
                "source": self.source_name,
            },
        ]

        # Pre-computed priority records matching Srujan's documented output shape.
        priorities: list[dict[str, Any]] = [
            {
                "incident_id": "inc-2026-002",
                "priority_score": 95.8,
                "priority_rank": 1,
                "scoring_model": "srujan-equity-v1-mock",
                "equity_breakdown": {
                    "vulnerable_population_score": 30.0,
                    "critical_facilities_score": 26.8,
                    "water_scarcity_exposure": 22.5,
                    "hydraulic_loss_severity": 16.5,
                },
                "rationale": "Highest human-impact risk: supplies 9 critical facilities (2 public hospitals) in a high-vulnerability ward with low household storage.",
                "comparison_methods": [
                    {"method": "equity_weighted", "label": "AquaSentinel Equity Model", "score": 95.8, "rank": 1},
                    {"method": "flow_loss_only", "label": "Volume Loss Only", "score": 71.2, "rank": 2},
                    {"method": "severity_only", "label": "Hydraulic Severity Only", "score": 86.0, "rank": 2},
                ],
                "computed_at": _iso_offset(now, -1),
                "data_source": self.source_name,
            },
            {
                "incident_id": "inc-2026-001",
                "priority_score": 91.2,
                "priority_rank": 2,
                "scoring_model": "srujan-equity-v1-mock",
                "equity_breakdown": {
                    "vulnerable_population_score": 23.4,
                    "critical_facilities_score": 21.8,
                    "water_scarcity_exposure": 19.0,
                    "hydraulic_loss_severity": 27.0,
                },
                "rationale": "Largest absolute water volume loss (4,850 L/hr) on a 450mm trunk, impacting 14,200 residents; ranked #2 behind critical hospital corridor exposure.",
                "comparison_methods": [
                    {"method": "equity_weighted", "label": "AquaSentinel Equity Model", "score": 91.2, "rank": 2},
                    {"method": "flow_loss_only", "label": "Volume Loss Only", "score": 96.4, "rank": 1},
                    {"method": "severity_only", "label": "Hydraulic Severity Only", "score": 94.0, "rank": 1},
                ],
                "computed_at": _iso_offset(now, -1),
                "data_source": self.source_name,
            },
            {
                "incident_id": "inc-2026-003",
                "priority_score": 73.6,
                "priority_rank": 3,
                "scoring_model": "srujan-equity-v1-mock",
                "equity_breakdown": {
                    "vulnerable_population_score": 18.2,
                    "critical_facilities_score": 16.4,
                    "water_scarcity_exposure": 20.0,
                    "hydraulic_loss_severity": 19.0,
                },
                "rationale": "Moderate-to-high seepage along HDPE distribution hub with manageable household buffer capacity.",
                "comparison_methods": [
                    {"method": "equity_weighted", "label": "AquaSentinel Equity Model", "score": 73.6, "rank": 3},
                    {"method": "flow_loss_only", "label": "Volume Loss Only", "score": 60.5, "rank": 3},
                    {"method": "severity_only", "label": "Hydraulic Severity Only", "score": 68.0, "rank": 3},
                ],
                "computed_at": _iso_offset(now, -2),
                "data_source": self.source_name,
            },
            {
                "incident_id": "inc-2026-004",
                "priority_score": 61.5,
                "priority_rank": 4,
                "scoring_model": "srujan-equity-v1-mock",
                "equity_breakdown": {
                    "vulnerable_population_score": 21.5,
                    "critical_facilities_score": 16.0,
                    "water_scarcity_exposure": 14.0,
                    "hydraulic_loss_severity": 10.0,
                },
                "rationale": "Low hydraulic loss today, elevated above baseline solely due to ward vulnerability exposure.",
                "comparison_methods": [
                    {"method": "equity_weighted", "label": "AquaSentinel Equity Model", "score": 61.5, "rank": 4},
                    {"method": "flow_loss_only", "label": "Volume Loss Only", "score": 31.0, "rank": 4},
                    {"method": "severity_only", "label": "Hydraulic Severity Only", "score": 44.0, "rank": 4},
                ],
                "computed_at": _iso_offset(now, -12),
                "data_source": self.source_name,
            },
        ]

        recommendations: list[dict[str, Any]] = [
            {
                "id": "rec-001",
                "incident_id": "inc-2026-002",
                "team_id": "team-bravo",
                "team_name": "Emergency Valve & Medical Corridor Unit B",
                "specialty": "critical_feeder_isolation",
                "availability_status": "available",
                "skill_match_score": 0.97,
                "distance_km": 1.6,
                "estimated_eta_min": 12,
                "rationale": "Closest available unit certified for cast-iron hospital corridor pressure stabilization.",
                "advisory_only": True,
                "created_at": _iso_offset(now, -1),
                "data_source": self.source_name,
            },
            {
                "id": "rec-002",
                "incident_id": "inc-2026-001",
                "team_id": "team-alpha",
                "team_name": "Rapid Trunk Crew Alpha",
                "specialty": "high_pressure_main_repair",
                "availability_status": "available",
                "skill_match_score": 0.95,
                "distance_km": 2.8,
                "estimated_eta_min": 19,
                "rationale": "Equipped with 450mm ductile-iron clamp sleeves and bypass pressure rigs.",
                "advisory_only": True,
                "created_at": _iso_offset(now, -1),
                "data_source": self.source_name,
            },
            {
                "id": "rec-003",
                "incident_id": "inc-2026-003",
                "team_id": "team-delta",
                "team_name": "South Zone Acoustic & HDPE Crew D",
                "specialty": "hdpe_electrofusion_repair",
                "availability_status": "on_standby",
                "skill_match_score": 0.89,
                "distance_km": 3.5,
                "estimated_eta_min": 26,
                "rationale": "Specializes in HDPE joint fusion and acoustic pinpointing without full sector shutdown.",
                "advisory_only": True,
                "created_at": _iso_offset(now, -2),
                "data_source": self.source_name,
            },
            {
                "id": "rec-004",
                "incident_id": "inc-2026-004",
                "team_id": "team-charlie",
                "team_name": "Ward Valve Maintenance Team C",
                "specialty": "valve_seal_inspection",
                "availability_status": "assigned_other",
                "skill_match_score": 0.84,
                "distance_km": 4.9,
                "estimated_eta_min": 42,
                "rationale": "Recommended for next open maintenance window; currently finishing scheduled meter calibration.",
                "advisory_only": True,
                "created_at": _iso_offset(now, -12),
                "data_source": self.source_name,
            },
        ]

        return SimulationSnapshot(
            data_source=self.source_name,
            wards=wards,
            nodes=nodes,
            edges=edges,
            readings=readings,
            incidents=incidents,
            incident_history=incident_history,
            priorities=priorities,
            recommendations=recommendations,
        )
