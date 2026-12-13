"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LeafletContext, createLeafletContext, type LeafletContextInterface } from "@react-leaflet/core";
import { Map as LeafletMap, latLngBounds } from "leaflet";
import {
  AttributionControl,
  CircleMarker,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
} from "react-leaflet";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  ShieldAlert,
  Users,
  WifiOff,
} from "lucide-react";
import { formatShortTime } from "@/lib/formatters";
import type { PublicNetworkEdge, PublicNetworkNode } from "@/types/api";

interface LandingBengaluruMapProps {
  nodes: PublicNetworkNode[];
  edges: PublicNetworkEdge[];
  selectedNodeId: string;
  onSelectNode: (nodeId: string) => void;
  dataSource: string;
}

const BENGALURU_DEFAULT_CENTER: [number, number] = [12.9616, 77.6163];
const BENGALURU_DEFAULT_ZOOM = 12;

const RISK_META: Record<
  PublicNetworkNode["risk_status"],
  {
    color: string;
    badgeBg: string;
    badgeBorder: string;
    badgeText: string;
    label: string;
    shortLabel: string;
  }
> = {
  normal: {
    color: "#16A34A",
    badgeBg: "rgba(22, 163, 74, 0.16)",
    badgeBorder: "rgba(34, 197, 94, 0.42)",
    badgeText: "#86EFAC",
    label: "Normal",
    shortLabel: "Normal",
  },
  watch: {
    color: "#D97706",
    badgeBg: "rgba(217, 119, 6, 0.18)",
    badgeBorder: "rgba(245, 158, 11, 0.45)",
    badgeText: "#FCD34D",
    label: "Watch",
    shortLabel: "Watch",
  },
  critical: {
    color: "#DC2626",
    badgeBg: "rgba(220, 38, 38, 0.18)",
    badgeBorder: "rgba(248, 113, 113, 0.48)",
    badgeText: "#FCA5A5",
    label: "Critical / Suspected Leak",
    shortLabel: "Critical",
  },
};

function LockedBengaluruMapContainer({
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
  const [initialZoom] = useState<number>(zoom);
  const [context, setContext] = useState<LeafletContextInterface | null>(null);

  const mapRef = useCallback(
    (container: HTMLDivElement | null) => {
      if (!container) return undefined;
      if ("_leaflet_id" in container) {
        delete (container as HTMLDivElement & { _leaflet_id?: number })._leaflet_id;
      }

      const map = new LeafletMap(container, {
        center: initialCenter,
        zoom: initialZoom,
        zoomControl: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        touchZoom: false,
        boxZoom: false,
        keyboard: false,
        dragging: false,
        attributionControl: false,
        zoomSnap: 1,
      });

      map.scrollWheelZoom.disable();
      map.doubleClickZoom.disable();
      map.touchZoom.disable();
      map.boxZoom.disable();
      map.keyboard.disable();
      map.dragging.disable();

      setContext(createLeafletContext(map));

      return () => {
        try {
          map.remove();
        } catch {
          // Ignore cleanup errors if DOM already detached
        }
      };
    },
    [initialCenter, initialZoom]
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

function BengaluruViewportFitter({
  nodes,
  isDesktopOverlay,
}: {
  nodes: PublicNetworkNode[];
  isDesktopOverlay: boolean;
}) {
  const map = useMap();

  useEffect(() => {
    if (nodes.length === 0) return;

    const bounds = latLngBounds(nodes.map((n) => [n.lat, n.lng] as [number, number]));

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
        const rightPad = isDesktopOverlay
          ? Math.min(316, Math.round(container.clientWidth * 0.42))
          : 22;
        const bottomPad = isDesktopOverlay ? 76 : 24;
        const topPad = isDesktopOverlay ? 46 : 44;

        map.fitBounds(bounds, {
          paddingTopLeft: [22, topPad],
          paddingBottomRight: [rightPad, bottomPad],
          maxZoom: 13,
          animate: false,
        });
      } catch {
        // Ignore transient errors during layout transitions
      }
    };

    let timer: ReturnType<typeof setTimeout> | undefined;
    map.whenReady(() => {
      fit();
      timer = setTimeout(fit, 160);
    });

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [map, nodes, isDesktopOverlay]);

  return null;
}

function formatNodeType(type: PublicNetworkNode["node_type"]): string {
  switch (type) {
    case "reservoir":
      return "Reservoir";
    case "pump":
      return "Booster Pump";
    case "valve":
      return "Control Valve";
    case "junction":
      return "Junction";
    default:
      return "Sensor Node";
  }
}

function formatSensorStatus(status: PublicNetworkNode["sensor_status"]): string {
  switch (status) {
    case "online":
      return "Online";
    case "degraded":
      return "Degraded";
    default:
      return "Offline";
  }
}

function formatVariance(bar: number, pct: number): string {
  const sign = bar > 0 ? "+" : "";
  const pctSign = pct > 0 ? "+" : "";
  return `${sign}${bar.toFixed(2)} bar (${pctSign}${pct.toFixed(1)}%)`;
}

function NodeInformationCard({
  node,
  reducedMotion,
}: {
  node: PublicNetworkNode;
  reducedMotion: boolean;
}) {
  const meta = RISK_META[node.risk_status];

  return (
    <AnimatePresence mode="wait">
      <motion.article
        key={node.id}
        initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        aria-live="polite"
        aria-label={`Selected monitoring node ${node.name}`}
        className="rounded-xl bg-[#081F40]/95 backdrop-blur-md border border-white/15 p-3.5 text-white shadow-[0_14px_34px_rgba(3,18,38,0.45)] space-y-2.5"
      >
        {/* Header */}
        <header className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#7CC4FF]">
              <MapPin className="w-3 h-3 shrink-0" />
              <span>
                {node.id} · {formatNodeType(node.node_type)}
              </span>
            </div>
            <h3 className="text-xs sm:text-[13px] font-semibold text-white leading-snug mt-0.5">
              {node.name}
            </h3>
          </div>
          <span
            className="shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold"
            style={{
              backgroundColor: meta.badgeBg,
              borderColor: meta.badgeBorder,
              color: meta.badgeText,
            }}
          >
            {meta.shortLabel}
          </span>
        </header>

        {/* Node Information */}
        <div className="border-t border-white/10 pt-2 space-y-1 text-[11px]">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Node Information</span>
            <span className="font-mono text-slate-300">
              Sensor: {formatSensorStatus(node.sensor_status)}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400 shrink-0">Ward</span>
            <span className="text-slate-100 font-medium text-right">
              {node.ward_name} ({node.ward_code})
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400 shrink-0">Location</span>
            <span className="text-slate-200 text-right leading-tight">
              {node.geographic_location}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400 shrink-0">Coords</span>
            <span className="font-mono text-[10.5px] text-sky-200 tabular-nums text-right">
              {node.lat.toFixed(4)}° N, {node.lng.toFixed(4)}° E
            </span>
          </div>
        </div>

        {/* Live Monitoring (Simulated) */}
        <div className="border-t border-white/10 pt-2 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Live Monitoring (Simulated)</span>
            <span className="font-mono text-sky-300 tabular-nums">
              {formatShortTime(node.last_updated_at)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <div className="rounded-lg bg-[#061831]/90 border border-white/10 px-2 py-1.5">
              <span className="text-[10px] text-slate-400 block">Pressure</span>
              <span className="font-mono font-semibold text-white tabular-nums">
                {node.pressure_bar !== null ? `${node.pressure_bar.toFixed(2)} bar` : "—"}
              </span>
            </div>
            <div className="rounded-lg bg-[#061831]/90 border border-white/10 px-2 py-1.5">
              <span className="text-[10px] text-slate-400 block">Flow Rate</span>
              <span className="font-mono font-semibold text-white tabular-nums">
                {node.flow_lps !== null ? `${node.flow_lps.toFixed(1)} L/s` : "—"}
              </span>
            </div>
            <div className="rounded-lg bg-[#061831]/90 border border-white/10 px-2 py-1.5 col-span-2 flex items-center justify-between gap-2">
              <span className="text-[10px] text-slate-400">Pressure Variance</span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  node.pressure_variance_bar <= -0.5
                    ? "text-red-300"
                    : node.pressure_variance_bar < 0
                      ? "text-amber-300"
                      : "text-emerald-300"
                }`}
              >
                {formatVariance(node.pressure_variance_bar, node.pressure_variance_pct)}
              </span>
            </div>
            <div className="rounded-lg bg-[#061831]/90 border border-white/10 px-2 py-1.5">
              <span className="text-[10px] text-slate-400 block">Leak Probability</span>
              <span className="font-mono font-semibold text-white tabular-nums">
                {Math.round(node.leak_probability * 100)}%
              </span>
            </div>
            <div className="rounded-lg bg-[#061831]/90 border border-white/10 px-2 py-1.5">
              <span className="text-[10px] text-slate-400 block">Sensor Confidence</span>
              <span className="font-mono font-semibold text-white tabular-nums">
                {Math.round(node.sensor_confidence * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* Risk Information */}
        <div className="border-t border-white/10 pt-2 space-y-1.5 text-[11px]">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Risk Information</span>
            <span className="font-mono text-white tabular-nums">
              Priority: {node.priority_score.toFixed(1)} / 100
            </span>
          </div>

          <div className="h-1.5 w-full rounded-full bg-[#061831] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.max(4, node.priority_score))}%`,
                backgroundColor: meta.color,
              }}
            />
          </div>

          {node.suspected_leak_alert ? (
            <div
              className="rounded-lg border px-2.5 py-1.5 space-y-0.5"
              style={{
                backgroundColor:
                  node.risk_status === "critical"
                    ? "rgba(220, 38, 38, 0.14)"
                    : "rgba(217, 119, 6, 0.14)",
                borderColor:
                  node.risk_status === "critical"
                    ? "rgba(248, 113, 113, 0.38)"
                    : "rgba(245, 158, 11, 0.38)",
              }}
            >
              <div className="flex items-start gap-1.5 font-semibold text-white leading-tight">
                {node.risk_status === "critical" ? (
                  <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                )}
                <span>{node.suspected_leak_alert}</span>
              </div>
              {node.anomaly_reason && (
                <p className="text-[10px] text-slate-300 leading-snug pl-5">
                  {node.anomaly_reason}
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-lg bg-[#061831]/80 border border-white/10 px-2.5 py-1.5 flex items-start gap-1.5 text-slate-300">
              {node.risk_status === "watch" ? (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              )}
              <span className="text-[10.5px] leading-snug">
                {node.anomaly_reason ??
                  "No suspected leak alert — operating within normal hydraulic corridor."}
              </span>
            </div>
          )}

          <div className="flex items-start gap-1.5 text-[10.5px] text-slate-300 leading-snug">
            <Users className="w-3.5 h-3.5 text-sky-300 shrink-0 mt-0.5" />
            <span>{node.human_impact.summary}</span>
          </div>
        </div>
      </motion.article>
    </AnimatePresence>
  );
}

function MapLegend() {
  return (
    <div
      aria-label="Map legend"
      className="rounded-xl bg-[#081F40]/92 backdrop-blur-md border border-white/15 px-3 py-2 text-[10.5px] text-slate-200 shadow-lg space-y-1.5"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A] border border-white/80" />
          <span>Normal</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] border border-white/80" />
          <span>Watch</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] border border-white/80" />
          <span>Critical / Suspected Leak</span>
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 pt-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-[3px] rounded-full bg-[#1D6FE8] inline-block" />
          <span>Simulated Underground Pipeline</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full border-2 border-white bg-transparent inline-block" />
          <span>Monitoring Node</span>
        </span>
        <span className="rounded bg-[#0D2B52] border border-[#38BDF8]/30 px-1.5 py-0.5 font-mono text-[9.5px] text-sky-300">
          DEMO / SIMULATED DATA
        </span>
      </div>
    </div>
  );
}

export default function LandingBengaluruMap({
  nodes,
  edges,
  selectedNodeId,
  onSelectNode,
  dataSource,
}: LandingBengaluruMapProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(760);
  const tilesLoadedRef = useRef<number>(0);
  const tileErrorsRef = useRef<number>(0);
  const [tileFallback, setTileFallback] = useState<boolean>(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width && width > 0) {
        setContainerWidth(width);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const isDesktopOverlay = containerWidth >= 620;

  const nodeById = useMemo(() => {
    const map = new Map<string, PublicNetworkNode>();
    for (const node of nodes) map.set(node.id, node);
    return map;
  }, [nodes]);

  const activeNode = useMemo(() => {
    return (
      nodeById.get(selectedNodeId) ??
      nodes.find((n) => n.risk_status === "critical") ??
      nodes[0] ??
      null
    );
  }, [nodeById, nodes, selectedNodeId]);

  const connectedEdgeIds = useMemo(() => {
    const set = new Set<string>();
    if (!activeNode) return set;
    for (const edge of edges) {
      if (edge.from_node_id === activeNode.id || edge.to_node_id === activeNode.id) {
        set.add(edge.id);
      }
    }
    return set;
  }, [activeNode, edges]);

  return (
    <div ref={containerRef} className="relative w-full space-y-3">
      {/* Map Frame */}
      <div
        className="aqua-landing-map relative isolate w-full h-[340px] sm:h-[380px] md:h-[520px] rounded-xl overflow-hidden border border-[#1E4B85]/60 shadow-inner"
        style={{
          touchAction: "pan-y",
          backgroundColor: "#E8F1FA",
          backgroundImage: tileFallback
            ? "linear-gradient(to right, rgba(22,117,209,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(22,117,209,0.12) 1px, transparent 1px)"
            : undefined,
          backgroundSize: tileFallback ? "28px 28px" : undefined,
        }}
      >
        <LockedBengaluruMapContainer
          center={BENGALURU_DEFAULT_CENTER}
          zoom={BENGALURU_DEFAULT_ZOOM}
          className="h-full w-full"
          style={{ background: tileFallback ? "transparent" : "#E8F1FA" }}
        >
          <BengaluruViewportFitter nodes={nodes} isDesktopOverlay={isDesktopOverlay} />
          <AttributionControl position="bottomright" prefix={false} />

          {!tileFallback && (
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              className="aqua-landing-osm-tiles"
              eventHandlers={{
                tileload: () => {
                  tilesLoadedRef.current += 1;
                  if (tileFallback) setTileFallback(false);
                },
                tileerror: () => {
                  tileErrorsRef.current += 1;
                  if (tileErrorsRef.current >= 4 && tilesLoadedRef.current === 0) {
                    setTileFallback(true);
                  }
                },
              }}
            />
          )}

          {/* Simulated Underground Pipeline Corridors */}
          {edges.map((edge) => {
            const isConnected = connectedEdgeIds.has(edge.id);
            const isTrunk = edge.diameter_mm >= 450;
            return (
              <React.Fragment key={edge.id}>
                {/* Subtle dark casing for street contrast */}
                <Polyline
                  positions={edge.corridor_path}
                  interactive={false}
                  pathOptions={{
                    color: "#081F40",
                    weight: isConnected ? 6.5 : isTrunk ? 5.5 : 4.5,
                    opacity: isConnected ? 0.38 : 0.25,
                    lineCap: "round",
                    lineJoin: "round",
                  }}
                />
                {/* Blue Simulated Pipeline Line */}
                <Polyline
                  positions={edge.corridor_path}
                  pathOptions={{
                    color: isConnected ? "#0284C7" : "#1D6FE8",
                    weight: isConnected ? 4.2 : isTrunk ? 3.5 : 2.8,
                    opacity: isConnected ? 0.98 : 0.88,
                    lineCap: "round",
                    lineJoin: "round",
                    dashArray: edge.status === "isolated" ? "6 5" : undefined,
                  }}
                >
                  <Tooltip sticky>
                    <div className="text-[11px] space-y-0.5">
                      <div className="font-semibold text-white">
                        Pipeline {edge.id.toUpperCase()} (Simulated)
                      </div>
                      <div className="text-sky-200 font-mono text-[10px]">
                        {edge.diameter_mm}mm {edge.material.replaceAll("_", " ")} ·{" "}
                        {edge.length_m.toFixed(0)}m
                      </div>
                    </div>
                  </Tooltip>
                </Polyline>
              </React.Fragment>
            );
          })}

          {/* Monitoring Nodes along Pipeline */}
          {nodes.map((node) => {
            const meta = RISK_META[node.risk_status];
            const isSelected = activeNode?.id === node.id;
            return (
              <React.Fragment key={node.id}>
                {/* Subtle outer selection / generous 28px-34px hit circle */}
                <CircleMarker
                  center={[node.lat, node.lng]}
                  radius={isSelected ? 16 : 13}
                  pathOptions={{
                    color: meta.color,
                    weight: isSelected ? 2 : 0,
                    opacity: isSelected ? 0.85 : 0,
                    fillColor: meta.color,
                    fillOpacity: isSelected ? 0.18 : 0.001,
                    className: "cursor-pointer",
                  }}
                  eventHandlers={{
                    click: () => onSelectNode(node.id),
                  }}
                />

                {/* Core Circular Monitoring Node */}
                <CircleMarker
                  center={[node.lat, node.lng]}
                  radius={isSelected ? 9.5 : 7.5}
                  pathOptions={{
                    color: "#FFFFFF",
                    weight: isSelected ? 2.5 : 2,
                    fillColor: meta.color,
                    fillOpacity: 0.98,
                    className: "cursor-pointer",
                  }}
                  eventHandlers={{
                    click: () => onSelectNode(node.id),
                  }}
                >
                  <Tooltip direction="top" offset={[0, -8]}>
                    <div className="text-[11px] space-y-0.5">
                      <div className="font-semibold text-white">
                        {node.name} ({node.id})
                      </div>
                      <div className="text-slate-300">
                        {node.ward_name} ·{" "}
                        <span style={{ color: meta.badgeText }}>{meta.label}</span>
                      </div>
                      <div className="font-mono text-[10px] text-sky-200">
                        {node.pressure_bar !== null
                          ? `${node.pressure_bar.toFixed(2)} bar`
                          : "—"}{" "}
                        ·{" "}
                        {node.flow_lps !== null ? `${node.flow_lps.toFixed(1)} L/s` : "—"}
                      </div>
                    </div>
                  </Tooltip>
                </CircleMarker>
              </React.Fragment>
            );
          })}
        </LockedBengaluruMapContainer>

        {/* Top-Left Geographic Context Pill */}
        <div className="pointer-events-none absolute top-3 left-3 z-[400] flex flex-wrap items-center gap-2">
          <div className="rounded-lg bg-[#081F40]/92 backdrop-blur-md border border-white/15 px-2.5 py-1 text-[11px] text-white shadow-md flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
            <span className="font-medium">Bengaluru, Karnataka</span>
            <span className="text-slate-400">·</span>
            <span className="font-mono text-[10px] text-sky-300">
              DEMO / SIMULATED
            </span>
          </div>
          {tileFallback && (
            <div className="rounded-lg bg-amber-950/90 border border-amber-400/40 px-2.5 py-1 text-[10.5px] text-amber-200 shadow-md inline-flex items-center gap-1.5">
              <WifiOff className="w-3 h-3" />
              <span>Map tiles offline — vector coordinates active</span>
            </div>
          )}
        </div>

        {/* Desktop/Tablet Floating Information Card & Legend */}
        {isDesktopOverlay && activeNode && (
          <div className="absolute top-3 right-3 z-[400] w-[274px] xl:w-[288px] max-h-[calc(100%-24px)] overflow-y-auto aqua-scroll">
            <NodeInformationCard node={activeNode} reducedMotion={prefersReducedMotion} />
          </div>
        )}

        {isDesktopOverlay && (
          <div className="pointer-events-none absolute bottom-3 left-3 z-[400] max-w-[calc(100%-320px)]">
            <MapLegend />
          </div>
        )}
      </div>

      {/* Mobile / Narrow-Container Stacked Legend & Node Card */}
      {!isDesktopOverlay && (
        <div className="space-y-3">
          <MapLegend />
          {activeNode && (
            <NodeInformationCard node={activeNode} reducedMotion={prefersReducedMotion} />
          )}
        </div>
      )}

      {/* Subtle Simulated Notice Footer */}
      <p className="text-[10.5px] text-slate-400 leading-relaxed flex flex-wrap items-center justify-between gap-2 px-0.5">
        <span>
          DEMO / SIMULATED DATA: Routes &amp; telemetry represent a simulated municipal
          monitoring model ({dataSource === "srujan_engine" ? "WNTR Engine" : "Simulated Network"}),
          not verified BWSSB pipeline locations or live field sensors.
        </span>
        <span className="font-mono text-slate-300">
          Click any node on the map to inspect
        </span>
      </p>
    </div>
  );
}
