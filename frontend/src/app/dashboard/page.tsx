"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  Buildings,
  CheckCircle,
  Database,
  HardDrive,
  Pulse,
  Scales,
  Warning,
  Wrench,
} from "@phosphor-icons/react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { OverviewCards } from "@/components/overview/OverviewCards";
import { PipelineMap } from "@/components/map/PipelineMap";
import { IncidentDetailModal } from "@/components/incidents/IncidentDetailModal";
import { IncidentDemoFlowPanel } from "@/components/incidents/IncidentDemoFlowPanel";
import { useAuth } from "@/lib/auth-context";
import { useSync } from "@/lib/sync-manager";
import { formatDuration, formatShortTime, getSeverityStyle, getStatusStyle } from "@/lib/formatters";
import type { IncidentItem } from "@/types/api";

const WINDOWS: Array<"6h" | "24h" | "7d"> = ["6h", "24h", "7d"];

function DashboardContent() {
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [mapNodeId, setMapNodeId] = useState<string | null>(null);
  const [inspectedIncidentId, setInspectedIncidentId] = useState<string | null>(null);
  const { user } = useAuth();
  const {
    loading,
    bundle,
    analyticsWindow,
    setAnalyticsWindow,
    connectivityState,
    totalPendingEvents,
    lastSyncAt,
  } = useSync();

  const incidents = useMemo(() => bundle?.incidents.incidents ?? [], [bundle]);
  const priorities = useMemo(() => bundle?.priorities.priorities ?? [], [bundle]);
  const recommendations = useMemo(
    () => bundle?.recommendations.recommendations ?? [],
    [bundle]
  );
  const wards = useMemo(() => bundle?.wards.wards ?? [], [bundle]);
  const flowSeries = useMemo(
    () => bundle?.analytics.flow_pressure_series ?? [],
    [bundle]
  );

  const canSeeImpactAndAnalytics = user?.role !== "field_crew";

  const activeIncident = useMemo(() => {
    if (selectedIncidentId) {
      const exact = incidents.find((i) => i.id === selectedIncidentId);
      if (exact) return exact;
    }
    return incidents.find((i) => i.status !== "resolved") ?? incidents[0] ?? null;
  }, [incidents, selectedIncidentId]);

  const recommendationByIncident = useMemo(() => {
    const map = new Map<string, (typeof recommendations)[number]>();
    for (const rec of recommendations) {
      if (!map.has(rec.incident_id)) {
        map.set(rec.incident_id, rec);
      }
    }
    return map;
  }, [recommendations]);

  const handleSelectIncident = (incidentOrId: IncidentItem | string) => {
    const inc =
      typeof incidentOrId === "string"
        ? incidents.find((i) => i.id === incidentOrId) ?? null
        : incidentOrId;
    if (!inc) return;
    setSelectedIncidentId(inc.id);
    setMapNodeId(inc.node_id);
  };

  const effectiveMapNodeId = mapNodeId ?? activeIncident?.node_id ?? undefined;

  const incidentCountByWard = useMemo(() => {
    const counts = new Map<string, number>();
    for (const inc of incidents) {
      if (inc.status !== "resolved") {
        counts.set(inc.ward_id, (counts.get(inc.ward_id) ?? 0) + 1);
      }
    }
    return counts;
  }, [incidents]);

  return (
    <DashboardShell>
      {loading && !bundle ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-32 rounded-2xl bg-white border border-[#DCE7F4] animate-pulse"
                aria-label="Loading overview metrics"
              />
            ))}
          </div>
          <div className="h-96 rounded-2xl bg-white border border-[#DCE7F4] animate-pulse" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Welcome Banner (Deep Navy matching Landing Page Banners) */}
          <div className="rounded-2xl bg-[#06264B] text-white border border-[#031A35] p-5 sm:p-6 shadow-[0_14px_36px_rgba(6,38,75,0.16)] flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#56B8F5]">
                Command Overview · DEMO / SIMULATED
              </p>
              <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
                Municipal Water Infrastructure Operations
              </h1>
              <p className="text-xs sm:text-sm text-slate-200 mt-1">
                Signed in as{" "}
                <span className="text-[#56B8F5] font-semibold">
                  {user?.full_name} ({user?.role_label})
                </span>{" "}
                · Scope: {user?.assigned_ward_id ?? user?.assigned_team_id ?? "City-Wide"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {activeIncident && (
                <button
                  type="button"
                  onClick={() => setInspectedIncidentId(activeIncident.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#031A35] hover:bg-[#0B3363] border border-[#56B8F5]/40 px-4 py-2 text-xs font-semibold text-[#56B8F5] transition-colors"
                >
                  <span>Inspect #{activeIncident.priority_rank ?? 1} Leak</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              <Link
                href="/live-map"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#031A35] hover:bg-[#0B3363] border border-white/15 px-4 py-2 text-xs font-medium text-white transition-colors"
              >
                <span>Full Map</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#56B8F5]" />
              </Link>
              <Link
                href="/repairs"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1675D1] hover:bg-[#1362B0] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors"
              >
                <span>Repair Queue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* 4 Required KPI Cards */}
          <OverviewCards />

          {/* Guided End-to-End Judge Walkthrough */}
          <IncidentDemoFlowPanel
            selectedIncidentId={activeIncident?.id ?? null}
            onSelectIncident={(id) => handleSelectIncident(id)}
            onInspectIncident={(id) => setInspectedIncidentId(id)}
          />

          {/* Section 1 & 2: Interactive Water Network Map + Recent Alerts */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-8 min-w-0">
              <PipelineMap
                selectedNodeId={effectiveMapNodeId}
                onSelectNode={(nodeId, incId) => {
                  setMapNodeId(nodeId);
                  if (incId) setSelectedIncidentId(incId);
                }}
                onInspectIncident={(id) => setInspectedIncidentId(id)}
              />
            </div>

            <section
              aria-labelledby="recent-alerts-heading"
              className="xl:col-span-4 rounded-2xl bg-white border border-[#DCE7F4] p-5 space-y-4 shadow-[0_8px_24px_rgba(6,38,75,0.06)]"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2
                    id="recent-alerts-heading"
                    className="text-sm font-semibold text-[#06264B] flex items-center gap-2"
                  >
                    <Warning className="w-4 h-4 text-red-600" weight="fill" />
                    <span>Recent Alerts</span>
                  </h2>
                  <p className="text-[11px] text-[#627D98]">
                    Click an alert to trace it or inspect dossier (DEMO / SIMULATED)
                  </p>
                </div>
                <Link
                  href="/leak-detection"
                  className="text-xs font-semibold text-[#1675D1] hover:underline inline-flex items-center gap-1"
                >
                  <span>All</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              {incidents.length === 0 ? (
                <div className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-6 text-center text-xs text-[#627D98]">
                  No suspected leak alerts in current scope.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                  {incidents.slice(0, 6).map((inc) => {
                    const isFocused = activeIncident?.id === inc.id;
                    return (
                      <div
                        key={inc.id}
                        className={`rounded-xl border p-3.5 space-y-2 transition-colors ${
                          isFocused
                            ? "bg-[#EAF4FC] border-[#1675D1] ring-1 ring-[#1675D1]/30"
                            : "bg-[#F4F7FA] hover:bg-[#EAF4FC] border-[#DCE7F4] hover:border-[#1675D1]/40"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectIncident(inc)}
                          className="w-full text-left space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-[#06264B] leading-snug">
                              {inc.title}
                            </p>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${getSeverityStyle(
                                inc.severity
                              )}`}
                            >
                              {inc.severity}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#627D98] font-mono">
                            <span>
                              {inc.ward_name} · {inc.node_id}
                            </span>
                            <span className="text-[#1675D1] font-semibold">
                              {inc.estimated_loss_lph.toLocaleString()} L/hr
                            </span>
                          </div>
                        </button>
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DCE7F4]/70 text-[11px]">
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase ${getStatusStyle(
                                inc.status
                              )}`}
                            >
                              {inc.status.replaceAll("_", " ")}
                            </span>
                            <span className="text-[#627D98]">
                              {formatDuration(inc.duration_minutes)}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              handleSelectIncident(inc);
                              setInspectedIncidentId(inc.id);
                            }}
                            className="font-semibold text-[#1675D1] hover:underline"
                          >
                            Dossier →
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Section 3 & 4: Water Usage Trend + Repair Priority Queue */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Water Usage Trend */}
            <section
              aria-labelledby="usage-trend-heading"
              className="lg:col-span-7 rounded-2xl bg-white border border-[#DCE7F4] p-5 flex flex-col justify-between gap-4 shadow-[0_8px_24px_rgba(6,38,75,0.06)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2
                    id="usage-trend-heading"
                    className="text-sm font-semibold text-[#06264B]"
                  >
                    Water Usage &amp; Pressure Trend
                  </h2>
                  <p className="text-[11px] text-[#627D98]">
                    Simulated flow (L/s) &amp; line pressure (bar) across monitored feeders
                  </p>
                </div>

                {canSeeImpactAndAnalytics && (
                  <div className="flex items-center gap-2.5">
                    <div
                      className="inline-flex rounded-lg border border-[#DCE7F4] bg-[#F4F7FA] p-0.5"
                      role="group"
                      aria-label="Trend time window"
                    >
                      {WINDOWS.map((win) => (
                        <button
                          key={win}
                          type="button"
                          onClick={() => setAnalyticsWindow(win)}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase transition-colors ${
                            analyticsWindow === win
                              ? "bg-[#1675D1] text-white"
                              : "text-[#334E68] hover:text-[#06264B]"
                          }`}
                        >
                          {win}
                        </button>
                      ))}
                    </div>
                    <Link
                      href="/analytics"
                      className="text-xs font-semibold text-[#1675D1] hover:underline"
                    >
                      Reports
                    </Link>
                  </div>
                )}
              </div>

              {!canSeeImpactAndAnalytics || flowSeries.length === 0 ? (
                <div className="h-56 rounded-xl bg-[#EAF4FC] border border-[#B8D4EE] flex flex-col items-center justify-center p-6 text-center space-y-2">
                  <Pulse className="w-6 h-6 text-[#1675D1]" />
                  <p className="text-xs text-[#334E68]">
                    {canSeeImpactAndAnalytics
                      ? "Waiting for simulated analytics time-series data."
                      : "City-wide usage trends are restricted for Field Repair Crew accounts. Use Live Pipeline Map or Repair Management for assigned tasks."}
                  </p>
                </div>
              ) : (
                <div className="h-64 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={220}>
                    <AreaChart
                      data={flowSeries}
                      margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="dashFlowGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#1675D1" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="#1675D1" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="dashPressGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#56B8F5" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="#56B8F5" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DCE7F4" />
                      <XAxis dataKey="label" tick={{ fill: "#627D98", fontSize: 11 }} />
                      <YAxis yAxisId="flow" tick={{ fill: "#627D98", fontSize: 11 }} />
                      <YAxis
                        yAxisId="pressure"
                        orientation="right"
                        tick={{ fill: "#627D98", fontSize: 11 }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#FFFFFF",
                          borderColor: "#DCE7F4",
                          borderRadius: "10px",
                          fontSize: "12px",
                          color: "#06264B",
                          boxShadow: "0 8px 24px rgba(6,38,75,0.12)",
                        }}
                      />
                      <Area
                        yAxisId="flow"
                        type="monotone"
                        dataKey="avg_flow_lps"
                        name="Flow (L/s)"
                        stroke="#1675D1"
                        fill="url(#dashFlowGrad)"
                        strokeWidth={2.2}
                      />
                      <Area
                        yAxisId="pressure"
                        type="monotone"
                        dataKey="avg_pressure_bar"
                        name="Pressure (bar)"
                        stroke="#56B8F5"
                        fill="url(#dashPressGrad)"
                        strokeWidth={2.2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            {/* Repair Priority Queue */}
            <section
              aria-labelledby="priority-queue-heading"
              className="lg:col-span-5 rounded-2xl bg-white border border-[#DCE7F4] p-5 flex flex-col justify-between gap-4 shadow-[0_8px_24px_rgba(6,38,75,0.06)]"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2
                    id="priority-queue-heading"
                    className="text-sm font-semibold text-[#06264B] flex items-center gap-2"
                  >
                    <Scales className="w-4 h-4 text-[#1675D1]" weight="duotone" />
                    <span>Repair Priority Queue</span>
                  </h2>
                  <p className="text-[11px] text-[#627D98]">
                    Equity-weighted repair order (DEMO / SIMULATED)
                  </p>
                </div>
                <Link
                  href="/repairs"
                  className="text-xs font-semibold text-[#1675D1] hover:underline inline-flex items-center gap-1"
                >
                  <span>Manage</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              <div className="space-y-2.5 flex-1">
                {priorities.length > 0 ? (
                  priorities.slice(0, 4).map((p) => {
                    const matchedRec = recommendationByIncident.get(p.incident_id);
                    const isFocused = activeIncident?.id === p.incident_id;
                    return (
                      <div
                        key={p.incident_id}
                        className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${
                          isFocused
                            ? "bg-[#EAF4FC] border-[#1675D1]"
                            : "bg-[#F4F7FA] hover:bg-[#EAF4FC] border-[#DCE7F4]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectIncident(p.incident_id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center gap-2">
                            <span className="rounded-md bg-white border border-[#B8D4EE] px-2 py-0.5 text-[11px] font-mono font-semibold text-[#1675D1]">
                              #{p.priority_rank}
                            </span>
                            <p className="truncate text-xs font-semibold text-[#06264B]">
                              {p.incident_title}
                            </p>
                          </div>
                          <p className="text-[11px] text-[#627D98] mt-1">
                            {p.ward_name} · {p.severity.toUpperCase()}
                            {matchedRec
                              ? ` · Crew: ${matchedRec.team_name} (~${matchedRec.estimated_eta_min}m${
                                  matchedRec.data_source === "srujan_engine" ? ", Est." : ""
                                })`
                              : ""}
                          </p>
                        </button>
                        <div className="text-right shrink-0 flex flex-col items-end gap-1">
                          <div>
                            <span className="text-sm font-bold font-mono text-[#06264B] tabular-nums">
                              {p.priority_score.toFixed(1)}
                            </span>
                            <span className="text-[10px] text-[#627D98]"> / 100</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              handleSelectIncident(p.incident_id);
                              setInspectedIncidentId(p.incident_id);
                            }}
                            className="text-[11px] font-semibold text-[#1675D1] hover:underline"
                          >
                            Inspect →
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : recommendations.length > 0 ? (
                  recommendations.slice(0, 4).map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-xl bg-[#F4F7FA] hover:bg-[#EAF4FC] border border-[#DCE7F4] p-3.5 flex items-center justify-between gap-3 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectIncident(rec.incident_id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-xs font-semibold text-[#06264B] flex items-center gap-1.5">
                          <Wrench className="w-3.5 h-3.5 text-amber-600" />
                          <span>{rec.team_name}</span>
                        </p>
                        <p className="text-[11px] text-[#627D98] mt-1">
                          {rec.ward_name} · {rec.specialty}
                        </p>
                      </button>
                      <div className="text-right shrink-0 font-mono text-xs font-semibold text-[#1675D1]">
                        {rec.estimated_eta_min} min ETA
                        {rec.data_source === "srujan_engine" && (
                          <span className="block text-[10px] font-sans font-normal text-[#627D98]">
                            Estimated (demo)
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            handleSelectIncident(rec.incident_id);
                            setInspectedIncidentId(rec.incident_id);
                          }}
                          className="mt-1 block ml-auto font-sans text-[11px] font-semibold text-[#1675D1] hover:underline"
                        >
                          Inspect →
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-6 text-center text-xs text-[#627D98]">
                    No queued priority items in current role scope.
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-[#EAF4FC] flex items-center justify-between text-[11px] text-[#627D98]">
                <span>Model: {bundle?.priorities.scoring_model ?? "equity-weighted"}</span>
                {canSeeImpactAndAnalytics && (
                  <Link href="/impact" className="font-semibold text-[#1675D1] hover:underline">
                    Compare vs FIFO →
                  </Link>
                )}
              </div>
            </section>
          </div>

          {/* Section 5 & 6: Ward Impact Overview + System Health */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Ward Impact Overview */}
            <section
              aria-labelledby="ward-impact-heading"
              className="lg:col-span-7 rounded-2xl bg-white border border-[#DCE7F4] p-5 space-y-4 shadow-[0_8px_24px_rgba(6,38,75,0.06)]"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2
                    id="ward-impact-heading"
                    className="text-sm font-semibold text-[#06264B] flex items-center gap-2"
                  >
                    <Buildings className="w-4 h-4 text-[#1675D1]" weight="duotone" />
                    <span>Ward Impact Overview</span>
                  </h2>
                  <p className="text-[11px] text-[#627D98]">
                    Sample municipal ward population &amp; vulnerability context (DEMO / SIMULATED)
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {wards.map((ward) => {
                  const openCount = incidentCountByWard.get(ward.id) ?? 0;
                  const wardIncident =
                    incidents.find((i) => i.ward_id === ward.id && i.status !== "resolved") ??
                    incidents.find((i) => i.ward_id === ward.id);
                  return (
                    <article
                      key={ward.id}
                      className="rounded-xl bg-[#F4F7FA] hover:bg-[#EAF4FC] border border-[#DCE7F4] p-4 flex flex-col justify-between gap-2.5 transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono font-semibold text-[#1675D1]">
                            {ward.code}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-mono font-semibold border ${
                              openCount > 0
                                ? "bg-red-50 text-red-700 border-red-200"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                            }`}
                          >
                            {openCount} leak{openCount === 1 ? "" : "s"}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-[#06264B]">{ward.name}</h3>
                        <div className="space-y-1 text-[11px] text-[#334E68] font-mono">
                          <p>Pop: {ward.population.toLocaleString()}</p>
                          <p>Critical Sites: {ward.critical_facilities_count}</p>
                          <p>Vulnerability: {(ward.vulnerability_index * 100).toFixed(0)}%</p>
                        </div>
                      </div>
                      {wardIncident ? (
                        <button
                          type="button"
                          onClick={() => handleSelectIncident(wardIncident)}
                          className="text-left text-[11px] font-semibold text-[#1675D1] hover:underline"
                        >
                          Trace Ward Leak →
                        </button>
                      ) : (
                        <Link
                          href="/live-map"
                          className="text-[11px] font-semibold text-[#1675D1] hover:underline"
                        >
                          View Ward Topology →
                        </Link>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>

            {/* System Health */}
            <section
              aria-labelledby="system-health-heading"
              className="lg:col-span-5 rounded-2xl bg-white border border-[#DCE7F4] p-5 flex flex-col justify-between gap-4 shadow-[0_8px_24px_rgba(6,38,75,0.06)]"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2
                    id="system-health-heading"
                    className="text-sm font-semibold text-[#06264B] flex items-center gap-2"
                  >
                    <HardDrive className="w-4 h-4 text-emerald-600" weight="duotone" />
                    <span>System Health</span>
                  </h2>
                  <p className="text-[11px] text-[#627D98]">
                    FastAPI, SQLite WAL persistence, and offline outbox diagnostics
                  </p>
                </div>
                <Link
                  href="/settings"
                  className="text-xs font-semibold text-[#1675D1] hover:underline inline-flex items-center gap-1"
                >
                  <span>Settings</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-3 space-y-1">
                  <span className="text-[11px] text-[#627D98]">API Status</span>
                  <p className="font-semibold text-emerald-700 uppercase flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5" weight="fill" />
                    {bundle?.health.status ?? "Offline"}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-3 space-y-1">
                  <span className="text-[11px] text-[#627D98]">Database</span>
                  <p className="font-mono font-semibold text-[#06264B] flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-[#1675D1]" />
                    SQLite {bundle?.health.database.journal_mode?.toUpperCase() ?? "WAL"}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-3 space-y-1">
                  <span className="text-[11px] text-[#627D98]">Connectivity</span>
                  <p className="font-mono font-semibold text-[#1675D1]">
                    {connectivityState.replaceAll("_", " ")}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-3 space-y-1">
                  <span className="text-[11px] text-[#627D98]">Pending Sync</span>
                  <p className="font-mono font-semibold text-[#06264B] tabular-nums">
                    {totalPendingEvents} queued
                  </p>
                </div>
              </div>

              <div className="text-[11px] text-[#627D98] flex items-center justify-between border-t border-[#EAF4FC] pt-2">
                <span>Adapter: {bundle?.health.data_source ?? "connecting"}</span>
                <span>Last sync: {formatShortTime(lastSyncAt)}</span>
              </div>
            </section>
          </div>
        </div>
      )}

      <IncidentDetailModal
        incidentId={inspectedIncidentId}
        onClose={() => setInspectedIncidentId(null)}
      />
    </DashboardShell>
  );
}

export default function AquaSentinelDashboardPage() {
  return (
    <AuthGuard allowedRoles={["system_admin", "city_engineer", "ward_engineer", "field_crew"]}>
      <DashboardContent />
    </AuthGuard>
  );
}
