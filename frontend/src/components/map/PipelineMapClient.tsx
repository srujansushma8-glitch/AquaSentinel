"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { LeafletContext, createLeafletContext, type LeafletContextInterface } from "@react-leaflet/core";
import { Map as LeafletMap } from "leaflet";
import {
  CircleMarker,
  Polygon,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
} from "react-leaflet";
import { AlertCircle, CheckCircle, Layers, MapPin, Radio, WifiOff, Globe } from "lucide-react";
import { useSync } from "@/lib/sync-manager";
import { formatDuration, formatShortTime, getSeverityStyle, getStatusStyle } from "@/lib/formatters";
import { GooglePipelineMap } from "@/components/map/GooglePipelineMap";
import type { PipelineNode } from "@/types/api";

interface PipelineMapClientProps {
  onInspectIncident: (incidentId: string) => void;
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string, incidentId: string | null) => void;
}

function ActivitySafeMapContainer({
  center,
  zoom,
  className,
  style,
  children,
}: {
  center: [number, number];
  zoom: number;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  const [initialCenter] = useState<[number, number]>(center);
  const [context, setContext] = useState<LeafletContextInterface | null>(null);

  const mapRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node) return undefined;
      if ("_leaflet_id" in node) {
        delete (node as HTMLDivElement & { _leaflet_id?: number })._leaflet_id;
      }
      const map = new LeafletMap(node, { scrollWheelZoom: true });
      map.setView(initialCenter, zoom);
      setContext(createLeafletContext(map));

      return () => {
        try {
          map.remove();
        } catch {
          // Ignore teardown errors if DOM node already detached
        }
      };
    },
    [initialCenter, zoom]
  );

  const mapIsLive = Boolean(
    context &&
      (context.map as LeafletMap & { _container?: HTMLElement })._container &&
      context.map.getPane("mapPane")
  );

  return (
    <div ref={mapRef} className={className} style={style}>
      {mapIsLive && context ? (
        <LeafletContext.Provider value={context}>{children}</LeafletContext.Provider>
      ) : null}
    </div>
  );
}

function FitBoundsHelper({ nodes }: { nodes: PipelineNode[] }) {
  const map = useMap();
  useEffect(() => {
    if (nodes.length === 0) return;
    const bounds = nodes.map((n) => [n.lat, n.lng] as [number, number]);
    const fit = () => {
      try {
        const container = map.getContainer();
        if (
          !container ||
          !container.isConnected ||
          container.clientWidth === 0 ||
          container.clientHeight === 0 ||
          !map.getPane("mapPane")
        ) {
          return;
        }
        map.invalidateSize({ animate: false });
        map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
      } catch {
        // Ignore transient bounds fit errors during route transitions
      }
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    map.whenReady(() => {
      fit();
      timer = setTimeout(fit, 180);
    });
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [map, nodes]);
  return null;
}

function getNodeColor(node: PipelineNode): string {
  if (node.has_active_leak || node.latest_reading?.status === "critical") return "#ef4444";
  if (node.sensor_status === "offline") return "#64748b";
  if (node.sensor_status === "degraded" || node.latest_reading?.is_abnormal) return "#f59e0b";
  if (node.node_type === "reservoir" || node.node_type === "pump") return "#00d4ff";
  return "#10b981";
}

function getPipeStyle(status: string) {
  if (status === "suspected_leak") {
    return { color: "#ef4444", weight: 4, opacity: 0.92, dashArray: "8 6" };
  }
  if (status === "isolated") {
    return { color: "#64748b", weight: 2.5, opacity: 0.7, dashArray: "4 6" };
  }
  return { color: "#38bdf8", weight: 3, opacity: 0.75 };
}

export default function PipelineMapClient({
  onInspectIncident,
  selectedNodeId: controlledNodeId,
  onSelectNode,
}: PipelineMapClientProps) {
  const { bundle, isOfflineActive, acknowledgeIncident } = useSync();
  const [internalNodeId, setInternalNodeId] = useState<string | null>(null);
  const [wardFilter, setWardFilter] = useState<string>("all");
  const [showWards, setShowWards] = useState<boolean>(true);
  const [showPipes, setShowPipes] = useState<boolean>(true);
  const googleMapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
  const googleMapsMapId = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID ?? "DEMO_MAP_ID";
  const [mapMode, setMapMode] = useState<"google" | "auto" | "offline_grid">(
    googleMapsApiKey ? "google" : "offline_grid"
  );
  const [tileFailed, setTileFailed] = useState<boolean>(false);
  const [ackFeedback, setAckFeedback] = useState<string | null>(null);

  const selectedNodeId = controlledNodeId !== undefined ? controlledNodeId : internalNodeId;

  const wards = useMemo(() => bundle?.wards.wards ?? [], [bundle]);
  const allNodes = useMemo(() => bundle?.sensors.nodes ?? [], [bundle]);
  const allConnections = useMemo(() => bundle?.sensors.connections ?? [], [bundle]);
  const incidents = useMemo(() => bundle?.incidents.incidents ?? [], [bundle]);

  const handleSelectNode = (nodeId: string) => {
    setInternalNodeId(nodeId);
    const matchingInc = incidents.find((inc) => inc.node_id === nodeId) ?? null;
    onSelectNode?.(nodeId, matchingInc?.id ?? null);
  };

  const visibleNodes = useMemo(() => {
    return allNodes.filter((n) => (wardFilter === "all" ? true : n.ward_id === wardFilter));
  }, [allNodes, wardFilter]);

  const nodeById = useMemo(() => {
    const map = new Map<string, PipelineNode>();
    for (const n of allNodes) map.set(n.id, n);
    return map;
  }, [allNodes]);

  const selectedNode = useMemo(() => {
    if (selectedNodeId && nodeById.has(selectedNodeId)) {
      return nodeById.get(selectedNodeId) ?? null;
    }
    return visibleNodes.find((n) => n.has_active_leak) ?? visibleNodes[0] ?? null;
  }, [nodeById, selectedNodeId, visibleNodes]);

  const selectedIncident = useMemo(() => {
    if (!selectedNode) return null;
    return incidents.find((inc) => inc.node_id === selectedNode.id) ?? null;
  }, [incidents, selectedNode]);

  const selectedWard = useMemo(() => {
    if (!selectedNode) return null;
    return wards.find((w) => w.id === selectedNode.ward_id) ?? null;
  }, [wards, selectedNode]);

  const nodeRecord = useMemo(() => {
    const rec: Record<string, PipelineNode> = {};
    for (const n of allNodes) rec[n.id] = n;
    return rec;
  }, [allNodes]);

  const useOfflineGrid = mapMode === "offline_grid" || isOfflineActive || (mapMode === "auto" && tileFailed);
  const useGoogleMaps = mapMode === "google" && !isOfflineActive;
  const center: [number, number] =
    visibleNodes.length > 0 ? [visibleNodes[0].lat, visibleNodes[0].lng] : [12.9716, 77.5946];

  const handleQuickAck = async () => {
    if (!selectedIncident) return;
    await acknowledgeIncident(
      selectedIncident.id,
      "acknowledged",
      `Acknowledged from pipeline map node ${selectedNode?.id ?? ""}`
    );
    setAckFeedback(
      isOfflineActive
        ? "Saved to browser IndexedDB offline queue (will sync on reconnect)."
        : "Acknowledged and persisted to SQLite."
    );
    setTimeout(() => setAckFeedback(null), 4000);
  };

  return (
    <section aria-labelledby="map-heading" className="aqua-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="map-heading" className="text-base font-semibold tracking-tight text-[#06264B]">
            Interactive Pipeline &amp; Ward Intelligence Map
          </h2>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Virtual pipeline topology, ward boundaries, suspected leak highlights, and node inspection (DEMO / SIMULATED)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            id="map-ward-filter"
            name="wardFilter"
            aria-label="Filter map by ward"
            value={wardFilter}
            onChange={(e) => setWardFilter(e.target.value)}
            className="rounded-lg border px-2.5 py-1.5 text-xs font-medium"
            style={{
              backgroundColor: "var(--bg-inset)",
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
            }}
          >
            <option value="all">All Wards</option>
            {wards.map((w) => (
              <option key={w.id} value={w.id}>
                {w.code} · {w.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowWards((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium"
            style={{
              backgroundColor: showWards ? "var(--accent-blue-soft)" : "var(--bg-inset)",
              borderColor: showWards ? "var(--border-strong)" : "var(--border-subtle)",
              color: showWards ? "var(--accent-blue)" : "var(--text-muted)",
            }}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Wards</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPipes((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium"
            style={{
              backgroundColor: showPipes ? "var(--accent-blue-soft)" : "var(--bg-inset)",
              borderColor: showPipes ? "var(--border-strong)" : "var(--border-subtle)",
              color: showPipes ? "var(--accent-blue)" : "var(--text-muted)",
            }}
          >
            <span>Pipes</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTileFailed(false);
              setMapMode((m) => {
                if (googleMapsApiKey) {
                  return m === "google" ? "auto" : m === "auto" ? "offline_grid" : "google";
                }
                return m === "offline_grid" ? "auto" : "offline_grid";
              });
            }}
            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium"
            style={{
              backgroundColor: useOfflineGrid
                ? "var(--status-warning-soft)"
                : useGoogleMaps
                  ? "var(--accent-blue-soft)"
                  : "var(--bg-inset)",
              borderColor: "var(--border-subtle)",
              color: useOfflineGrid
                ? "var(--status-warning)"
                : useGoogleMaps
                  ? "var(--accent-blue)"
                  : "var(--text-secondary)",
            }}
            title={
              googleMapsApiKey
                ? "Switch between Google Maps, Dark Leaflet Tiles, and Offline Vector Canvas"
                : "Switch between Offline Vector Canvas and Dark Leaflet Map"
            }
          >
            {useOfflineGrid ? (
              <WifiOff className="h-3.5 w-3.5" />
            ) : (
              <Globe className="h-3.5 w-3.5" />
            )}
            <span>
              {useOfflineGrid
                ? "Offline Vector Canvas"
                : useGoogleMaps
                  ? "Google Maps"
                  : "Dark Leaflet"}
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_310px]">
        {/* Leaflet Canvas */}
        <div
          className="relative isolate z-0 h-[430px] overflow-hidden rounded-xl border sm:h-[480px]"
          style={{
            borderColor: "var(--border-strong)",
            backgroundColor: "#EAF4FC",
            backgroundImage: useOfflineGrid
              ? "linear-gradient(to right, rgba(22,117,209,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(22,117,209,0.12) 1px, transparent 1px)"
              : undefined,
            backgroundSize: useOfflineGrid ? "32px 32px" : undefined,
          }}
        >
          {useGoogleMaps ? (
            <GooglePipelineMap
              apiKey={googleMapsApiKey}
              mapId={googleMapsMapId}
              wards={wards}
              visibleNodes={visibleNodes}
              nodeRecord={nodeRecord}
              connections={allConnections}
              incidents={incidents}
              wardFilter={wardFilter}
              showWards={showWards}
              showPipes={showPipes}
              selectedNode={selectedNode}
              onSelectNode={(id) => handleSelectNode(id)}
              onInspectIncident={onInspectIncident}
              onFallbackOffline={() => setMapMode("offline_grid")}
            />
          ) : (
          <ActivitySafeMapContainer
            center={center}
            zoom={13}
            className="h-full w-full"
            style={{ background: useOfflineGrid ? "transparent" : "var(--bg-inset)" }}
          >
            <FitBoundsHelper nodes={visibleNodes} />

            {!useOfflineGrid && (
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                className="aqua-leaflet-dark-tiles"
                eventHandlers={{
                  tileerror: () => setTileFailed(true),
                }}
              />
            )}

            {/* Ward Boundary Polygons */}
            {showWards &&
              wards
                .filter((w) => (wardFilter === "all" ? true : w.id === wardFilter))
                .map((ward) => {
                  const ring = ward.boundary_geojson.coordinates[0] ?? [];
                  const positions = ring.map(([lng, lat]) => [lat, lng] as [number, number]);
                  const hasLeak = ward.active_incidents_count > 0;
                  return (
                    <Polygon
                      key={ward.id}
                      positions={positions}
                      pathOptions={{
                        color: hasLeak ? "#f59e0b" : "#38bdf8",
                        weight: hasLeak ? 1.8 : 1.2,
                        fillColor: hasLeak ? "#ef4444" : "#2563eb",
                        fillOpacity: hasLeak ? 0.1 : 0.06,
                        dashArray: "4 4",
                      }}
                    >
                      <Tooltip sticky>
                        <div className="text-xs">
                          <strong>
                            {ward.code}: {ward.name}
                          </strong>
                          <div>Vulnerability Index: {(ward.vulnerability_index * 100).toFixed(0)}%</div>
                          <div>Active Incidents: {ward.active_incidents_count}</div>
                        </div>
                      </Tooltip>
                    </Polygon>
                  );
                })}

            {/* Pipe Connections */}
            {showPipes &&
              allConnections.map((edge) => {
                const from = nodeById.get(edge.from_node_id);
                const to = nodeById.get(edge.to_node_id);
                if (!from || !to) return null;
                if (
                  wardFilter !== "all" &&
                  from.ward_id !== wardFilter &&
                  to.ward_id !== wardFilter
                ) {
                  return null;
                }
                return (
                  <Polyline
                    key={edge.id}
                    positions={[
                      [from.lat, from.lng],
                      [to.lat, to.lng],
                    ]}
                    pathOptions={getPipeStyle(edge.status)}
                  >
                    <Tooltip sticky>
                      <div className="text-xs">
                        <strong>Pipe {edge.id}</strong> ({edge.status.replace("_", " ")})
                        <div>
                          {edge.diameter_mm}mm {edge.material.replace("_", " ")} ·{" "}
                          {edge.length_m.toFixed(0)}m
                        </div>
                      </div>
                    </Tooltip>
                  </Polyline>
                );
              })}

            {/* Pipeline Sensor & Infrastructure Nodes */}
            {visibleNodes.map((node) => {
              const color = getNodeColor(node);
              const isSelected = selectedNode?.id === node.id;
              return (
                <React.Fragment key={node.id}>
                  {node.has_active_leak && (
                    <CircleMarker
                      center={[node.lat, node.lng]}
                      radius={16}
                      pathOptions={{
                        color: "#ef4444",
                        weight: 1.5,
                        fillColor: "#ef4444",
                        fillOpacity: 0.22,
                        className: "leak-pulse-ring",
                      }}
                    />
                  )}
                  <CircleMarker
                    center={[node.lat, node.lng]}
                    radius={isSelected ? 10 : 7.5}
                    pathOptions={{
                      color: isSelected ? "#ffffff" : color,
                      weight: isSelected ? 3 : 2,
                      fillColor: color,
                      fillOpacity: 0.92,
                    }}
                    eventHandlers={{
                      click: () => handleSelectNode(node.id),
                    }}
                  >
                    <Tooltip direction="top" offset={[0, -6]}>
                      <div className="text-xs">
                        <strong>{node.name}</strong>
                        <div>
                          {node.ward_name} · {node.sensor_status.toUpperCase()}
                        </div>
                        {node.latest_reading && (
                          <div>
                            Flow: {node.latest_reading.flow_lps.toFixed(1)} L/s · Pressure:{" "}
                            {node.latest_reading.pressure_bar.toFixed(2)} bar
                          </div>
                        )}
                      </div>
                    </Tooltip>
                  </CircleMarker>
                </React.Fragment>
              );
            })}
          </ActivitySafeMapContainer>
          )}

          {/* Compact Map Legend Overlay */}
          <div
            className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap gap-2.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium shadow-sm"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.94)",
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
            }}
          >
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
              Suspected Leak
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              Degraded / Alert
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
              Reservoir / Pump
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              Normal
            </span>
          </div>
        </div>

        {/* Selected Node & Incident Detail Inspector */}
        <aside
          className="aqua-scroll flex max-h-[480px] flex-col justify-between gap-4 rounded-xl border p-4"
          style={{
            backgroundColor: "var(--bg-inset)",
            borderColor: "var(--border-subtle)",
          }}
          aria-label="Selected pipeline node inspector"
        >
          {selectedNode ? (
            <>
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#1675D1]">
                      <MapPin className="h-3 w-3" />
                      {selectedNode.id} · {selectedNode.node_type}
                    </span>
                    <h3 className="mt-0.5 text-sm font-semibold">{selectedNode.name}</h3>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {selectedNode.ward_name} · Elevation {selectedNode.elevation_m} m
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${getStatusStyle(
                      selectedNode.sensor_status
                    )}`}
                  >
                    {selectedNode.sensor_status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div
                    className="rounded-lg border p-2.5"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <span style={{ color: "var(--text-muted)" }}>Latest Flow</span>
                    <p className="mt-0.5 text-sm font-bold tabular-nums">
                      {selectedNode.latest_reading
                        ? `${selectedNode.latest_reading.flow_lps.toFixed(2)} L/s`
                        : "—"}
                    </p>
                  </div>
                  <div
                    className="rounded-lg border p-2.5"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <span style={{ color: "var(--text-muted)" }}>Latest Pressure</span>
                    <p className="mt-0.5 text-sm font-bold tabular-nums">
                      {selectedNode.latest_reading
                        ? `${selectedNode.latest_reading.pressure_bar.toFixed(2)} bar`
                        : "—"}
                    </p>
                  </div>
                </div>

                {selectedNode.latest_reading?.anomaly_reason && (
                  <div
                    className="rounded-lg border px-3 py-2 text-xs text-amber-900"
                    style={{
                      backgroundColor: "var(--status-warning-soft)",
                      borderColor: "#FDE68A",
                    }}
                  >
                    {selectedNode.latest_reading.anomaly_reason}
                  </div>
                )}

                {selectedWard && (
                  <div
                    className="rounded-lg border p-3 text-xs"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="mb-1 flex items-center justify-between font-semibold text-[#1675D1]">
                      <span>Ward Context ({selectedWard.code})</span>
                      <span className="tabular-nums">
                        Pop. {selectedWard.population.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between" style={{ color: "var(--text-secondary)" }}>
                      <span>Vulnerability Index</span>
                      <span className="font-semibold tabular-nums">
                        {(selectedWard.vulnerability_index * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div className="mt-1 flex justify-between" style={{ color: "var(--text-secondary)" }}>
                      <span>Critical Facilities</span>
                      <span className="font-semibold tabular-nums">
                        {selectedWard.critical_facilities_count}
                      </span>
                    </div>
                  </div>
                )}

                {selectedIncident ? (
                  <div
                    className="rounded-xl border p-3.5 text-xs"
                    style={{
                      backgroundColor: "#FEF2F2",
                      borderColor: "#FECACA",
                    }}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Active Incident #{selectedIncident.priority_rank ?? "—"}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${getSeverityStyle(
                          selectedIncident.severity
                        )}`}
                      >
                        {selectedIncident.severity}
                      </span>
                    </div>
                    <p className="font-semibold text-[#06264B]">{selectedIncident.title}</p>
                    <div className="mt-2 grid grid-cols-2 gap-1.5 tabular-nums text-[11px]" style={{ color: "var(--text-secondary)" }}>
                      <span>
                        Likelihood: {(selectedIncident.leak_likelihood * 100).toFixed(0)}%
                      </span>
                      <span>
                        Loss: {selectedIncident.estimated_loss_lph.toLocaleString()} L/hr
                      </span>
                      <span>
                        Priority Score: {selectedIncident.priority_score?.toFixed(1) ?? "—"}
                      </span>
                      <span>
                        Duration: {formatDuration(selectedIncident.duration_minutes)}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onInspectIncident(selectedIncident.id)}
                        className="flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white"
                        style={{ backgroundColor: "var(--accent-blue)" }}
                      >
                        Inspect Dossier
                      </button>
                      <button
                        type="button"
                        disabled={selectedIncident.status !== "active"}
                        onClick={() => void handleQuickAck()}
                        className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold disabled:opacity-45"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--border-strong)",
                          color: "var(--accent-blue)",
                        }}
                      >
                        {selectedIncident.status === "active"
                          ? "Acknowledge"
                          : selectedIncident.status.replaceAll("_", " ")}
                      </button>
                      <Link
                        href={`/incidents/${encodeURIComponent(selectedIncident.id)}`}
                        className="rounded-lg border border-[#DCE7F4] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#06264B] hover:bg-[#EAF4FC]"
                      >
                        Full Page
                      </Link>
                    </div>
                    {ackFeedback && (
                      <p className="mt-2 flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                        <CheckCircle className="h-3 w-3 shrink-0" />
                        {ackFeedback}
                      </p>
                    )}
                  </div>
                ) : (
                  <div
                    className="rounded-lg border p-3 text-xs"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-muted)",
                    }}
                  >
                    <span className="flex items-center gap-1.5 font-semibold text-emerald-700">
                      <Radio className="h-3.5 w-3.5" />
                      No active leak incident at this node.
                    </span>
                    <span className="mt-1 block">
                      Last seen: {formatShortTime(selectedNode.last_seen_at)}
                    </span>
                  </div>
                )}
              </div>
            </>
          ) : (
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Click any node on the pipeline map to inspect telemetry and leak risk.
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}
