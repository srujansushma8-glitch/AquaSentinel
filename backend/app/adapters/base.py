"""Abstract protocol defining the boundary with Srujan's simulation & intelligence engine."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Protocol


@dataclass(frozen=True)
class SimulationSnapshot:
    """Normalized dataset container returned by a SimulationAdapter."""

    data_source: str
    wards: list[dict[str, Any]]
    nodes: list[dict[str, Any]]
    edges: list[dict[str, Any]]
    readings: list[dict[str, Any]]
    incidents: list[dict[str, Any]]
    incident_history: list[dict[str, Any]]
    priorities: list[dict[str, Any]]
    recommendations: list[dict[str, Any]]


class SimulationAdapter(Protocol):
    """Contract implemented by MockSimulationAdapter and SrujanEngineAdapter."""

    source_name: str

    def load_initial_snapshot(self) -> SimulationSnapshot:
        """Return baseline topology, historical telemetry, incidents, and Srujan priorities."""
        ...
