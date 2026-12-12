"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  ColorScheme,
  InfoWindow,
  Map as GoogleMap,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from "@vis.gl/react-google-maps";
import { KeyRound, ExternalLink, AlertTriangle } from "lucide-react";
import type { IncidentItem, PipeConnection, PipelineNode, WardSummary } from "@/types/api";

interface GooglePipelineMapProps {
  apiKey: string;
  mapId?: string;
  wards: WardSummary[];
  visibleNodes: PipelineNode[];
  nodeRecord: Record<string, PipelineNode>;
  connections: PipeConnection[];
  incidents: IncidentItem[];
  wardFilter: string;
  showWards: boolean;
  showPipes: boolean;
  selectedNode: PipelineNode | null;
  onSelectNode: (nodeId: string) => void;
  onInspectIncident: (incidentId: string) => void;
  onFallbackOffline: () => void;
}

function getNodeColor(node: PipelineNode): string {
  if (node.has_active_leak || node.latest_reading?.status === "critical") return "#ef4444";
  if (node.sensor_status === "offline") return "#64748b";
  if (node.sensor_status === "degraded" || node.latest_reading?.is_abnormal) return "#f59e0b";
  if (node.node_type === "reservoir" || node.node_type === "pump") return "#00d4ff";
  return "#10b981";
}

function PipelineOverlays({
  wards,
  visibleNodes,
  nodeRecord,
  connections,
  wardFilter,
  showWards,
  showPipes,
}: {
  wards: WardSummary[];
  visibleNodes: PipelineNode[];
  nodeRecord: Record<string, PipelineNode>;
  connections: PipeConnection[];
  wardFilter: string;
  showWards: boolean;
  showPipes: boolean;
}) {
  const map = useMap();
  const overlaysRef = useRef<(google.maps.Polygon | google.maps.Polyline)[]>([]);
  const lastBoundsKeyRef = useRef<string>("");

  // Fit bounds when visible nodes change
  useEffect(() => {
    if (!map || visibleNodes.length === 0) return;
    const key = visibleNodes.map((n) => `${n.id}:${n.lat.toFixed(4)},${n.lng.toFixed(4)}`).join("|");
    if (key === lastBoundsKeyRef.current) return;
    lastBoundsKeyRef.current = key;

    const bounds = new google.maps.LatLngBounds();
    for (const n of visibleNodes) {
      bounds.extend({ lat: n.lat, lng: n.lng });
    }
    map.fitBounds(bounds, 44);
  }, [map, visibleNodes]);

  // Render ward polygons & pipeline polylines imperatively via useRef
  useEffect(() => {
    if (!map) return;

    for (const overlay of overlaysRef.current) {
      overlay.setMap(null);
    }
    overlaysRef.current = [];

    if (showWards) {
      const filteredWards = wards.filter((w) => (wardFilter === "all" ? true : w.id === wardFilter));
      for (const ward of filteredWards) {
        const ring = ward.boundary_geojson.coordinates[0] ?? [];
        if (ring.length < 3) continue;
        const paths = ring.map(([lng, lat]) => ({ lat, lng }));
        const hasLeak = ward.active_incidents_count > 0;

        const polygon = new google.maps.Polygon({
          paths,
          strokeColor: hasLeak ? "#f59e0b" : "#38bdf8",
          strokeOpacity: 0.78,
          strokeWeight: hasLeak ? 2 : 1.2,
          fillColor: hasLeak ? "#ef4444" : "#2563eb",
          fillOpacity: hasLeak ? 0.14 : 0.08,
          clickable: false,
        });
        polygon.setMap(map);
        overlaysRef.current.push(polygon);
      }
    }

    if (showPipes) {
      for (const edge of connections) {
        const from = nodeRecord[edge.from_node_id];
        const to = nodeRecord[edge.to_node_id];
        if (!from || !to) continue;
        if (wardFilter !== "all" && from.ward_id !== wardFilter && to.ward_id !== wardFilter) {
          continue;
        }

        const isLeak = edge.status === "suspected_leak";
        const isIsolated = edge.status === "isolated";

        const dashSymbol: google.maps.Symbol = {
          path: "M 0,-1 0,1",
          strokeOpacity: 1,
          scale: isLeak ? 3.5 : 2.5,
        };

        const polyline = new google.maps.Polyline({
          path: [
            { lat: from.lat, lng: from.lng },
            { lat: to.lat, lng: to.lng },
          ],
          strokeColor: isLeak ? "#ef4444" : isIsolated ? "#64748b" : "#00d4ff",
          strokeOpacity: isLeak || isIsolated ? 0 : 0.85,
          strokeWeight: isLeak ? 4.5 : isIsolated ? 2.5 : 3.2,
          icons:
            isLeak || isIsolated
              ? [
                  {
                    icon: dashSymbol,
                    offset: "0",
                    repeat: isLeak ? "16px" : "12px",
                  },
                ]
              : undefined,
          clickable: false,
        });
        polyline.setMap(map);
        overlaysRef.current.push(polyline);
      }
    }

    return () => {
      for (const overlay of overlaysRef.current) {
        overlay.setMap(null);
      }
      overlaysRef.current = [];
    };
  }, [map, wards, connections, nodeRecord, wardFilter, showWards, showPipes]);

  return null;
}

function NodeAdvancedMarker({
  node,
  isSelected,
  incident,
  isInfoOpen,
  onSelect,
  onCloseInfo,
  onInspectIncident,
}: {
  node: PipelineNode;
  isSelected: boolean;
  incident: IncidentItem | null;
  isInfoOpen: boolean;
  onSelect: () => void;
  onCloseInfo: () => void;
  onInspectIncident: (incidentId: string) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const color = getNodeColor(node);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: node.lat, lng: node.lng }}
        title={`${node.name} (${node.sensor_status})`}
        onClick={onSelect}
        zIndex={node.has_active_leak ? 30 : isSelected ? 20 : 10}
      >
        <div className="relative flex items-center justify-center">
          {node.has_active_leak && (
            <span
              className="leak-pulse-ring absolute h-8 w-8 rounded-full"
              style={{
                backgroundColor: "rgba(239, 68, 68, 0.28)",
                border: "1.5px solid #ef4444",
              }}
            />
          )}
          <span
            className="relative block rounded-full transition-transform"
            style={{
              width: isSelected ? 18 : 14,
              height: isSelected ? 18 : 14,
              backgroundColor: color,
              border: isSelected ? "2.5px solid #ffffff" : "2px solid #050b18",
              boxShadow: node.has_active_leak
                ? "0 0 12px rgba(239, 68, 68, 0.85)"
                : "0 2px 6px rgba(0, 0, 0, 0.65)",
            }}
          />
        </div>
      </AdvancedMarker>

      {isInfoOpen && marker && (
        <InfoWindow anchor={marker} onCloseClick={onCloseInfo} maxWidth={260}>
          <div className="space-y-1.5 text-xs text-slate-900">
            <div className="font-bold text-slate-950">{node.name}</div>
            <div className="text-[11px] text-slate-600">
              {node.ward_name} · {node.sensor_status.toUpperCase()}
            </div>
            {node.latest_reading && (
              <div className="rounded bg-slate-100 px-2 py-1 font-mono text-[11px] text-slate-800">
                Flow: {node.latest_reading.flow_lps.toFixed(1)} L/s | Pressure:{" "}
                {node.latest_reading.pressure_bar.toFixed(2)} bar
              </div>
            )}
            {incident && (
              <div className="pt-1">
                <div className="font-semibold text-rose-700">{incident.title}</div>
                <button
                  type="button"
                  onClick={() => onInspectIncident(incident.id)}
                  className="mt-1.5 w-full rounded bg-sky-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-sky-500"
                >
                  Inspect Leak Incident
                </button>
              </div>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function GoogleMapStatusGuard({
  children,
  onFallbackOffline,
}: {
  children: React.ReactNode;
  onFallbackOffline: () => void;
}) {
  const status = useApiLoadingStatus();

  if (status === APILoadingStatus.AUTH_FAILURE || status === APILoadingStatus.FAILED) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
        <AlertTriangle className="h-8 w-8 text-amber-400" />
        <p className="text-sm font-semibold text-white">
          Google Maps failed to authenticate or load
        </p>
        <p className="max-w-md text-xs text-slate-300">
          Verify your <code className="text-cyan-300">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> has
          the Maps JavaScript API enabled and allows this referrer.
        </p>
        <button
          type="button"
          onClick={onFallbackOffline}
          className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
        >
          Switch to Offline Vector Canvas
        </button>
      </div>
    );
  }

  return <>{children}</>;
}

export function GooglePipelineMap({
  apiKey,
  mapId,
  wards,
  visibleNodes,
  nodeRecord,
  connections,
  incidents,
  wardFilter,
  showWards,
  showPipes,
  selectedNode,
  onSelectNode,
  onInspectIncident,
  onFallbackOffline,
}: GooglePipelineMapProps) {
  const [infoNodeId, setInfoNodeId] = useState<string | null>(null);

  const incidentByNode = useMemo(() => {
    const out: Record<string, IncidentItem> = {};
    for (const inc of incidents) {
      if (!out[inc.node_id]) out[inc.node_id] = inc;
    }
    return out;
  }, [incidents]);

  const defaultCenter = useMemo(() => {
    if (visibleNodes.length > 0) {
      return { lat: visibleNodes[0].lat, lng: visibleNodes[0].lng };
    }
    return { lat: 12.9716, lng: 77.5946 };
  }, [visibleNodes]);

  if (!apiKey.trim()) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/10">
          <KeyRound className="h-6 w-6 text-cyan-300" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold text-white">
            Google Maps API Key Required
          </h3>
          <p className="max-w-md text-xs leading-relaxed text-slate-300">
            Add <code className="rounded bg-slate-900 px-1.5 py-0.5 text-cyan-300">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code>{" "}
            inside <code className="rounded bg-slate-900 px-1.5 py-0.5 text-slate-200">frontend/.env.local</code>{" "}
            and restart the frontend to render live Google Maps pipeline detection.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <a
            href="https://mapsplatform.google.com/maps-demo-key?utm_campaign=gmp_git_agentskills_v1"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
          >
            Get Free Maps Demo Key
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={onFallbackOffline}
            className="rounded-lg border border-sky-400/30 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/60"
          >
            Use Offline Vector Canvas
          </button>
        </div>
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey} libraries={["marker"]}>
      <GoogleMapStatusGuard onFallbackOffline={onFallbackOffline}>
        <GoogleMap
          mapId={mapId || "DEMO_MAP_ID"}
          defaultCenter={defaultCenter}
          defaultZoom={13}
          colorScheme={ColorScheme.DARK}
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={true}
          fullscreenControl={true}
          internalUsageAttributionIds={["gmp_git_agentskills_v1"]}
          className="h-full w-full"
        >
          <PipelineOverlays
            wards={wards}
            visibleNodes={visibleNodes}
            nodeRecord={nodeRecord}
            connections={connections}
            wardFilter={wardFilter}
            showWards={showWards}
            showPipes={showPipes}
          />

          {visibleNodes.map((node) => (
            <NodeAdvancedMarker
              key={node.id}
              node={node}
              isSelected={selectedNode?.id === node.id}
              incident={incidentByNode[node.id] ?? null}
              isInfoOpen={infoNodeId === node.id}
              onSelect={() => {
                onSelectNode(node.id);
                setInfoNodeId(node.id);
              }}
              onCloseInfo={() => setInfoNodeId(null)}
              onInspectIncident={onInspectIncident}
            />
          ))}
        </GoogleMap>
      </GoogleMapStatusGuard>
    </APIProvider>
  );
}
