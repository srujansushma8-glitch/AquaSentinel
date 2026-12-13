"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle,
  Compass,
  Drop,
  Eye,
  Pulse,
  Scales,
  ShieldCheck,
  Warning,
  Wrench,
} from "@phosphor-icons/react";
import { apiClient } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { useSync } from "@/lib/sync-manager";
import { formatDuration, formatShortTime, getSeverityStyle, getStatusStyle } from "@/lib/formatters";
import type { IncidentItem } from "@/types/api";

interface IncidentDemoFlowPanelProps {
  selectedIncidentId: string | null;
  onSelectIncident: (incidentId: string) => void;
  onInspectIncident: (incidentId: string) => void;
}

const LIFECYCLE_STEPS: Array<{ key: string; label: string }> = [
  { key: "active", label: "Detected" },
  { key: "acknowledged", label: "Acknowledged" },
  { key: "investigating", label: "Investigating" },
  { key: "resolved", label: "Resolved" },
];

function getLifecycleIndex(status: string): number {
  const idx = LIFECYCLE_STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

export function IncidentDemoFlowPanel({
  selectedIncidentId,
  onSelectIncident,
  onInspectIncident,
}: IncidentDemoFlowPanelProps) {
  const { user, hasPermission } = useAuth();
  const { bundle, isOfflineActive, acknowledgeIncident, syncNow } = useSync();

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const incidents = useMemo(() => bundle?.incidents.incidents ?? [], [bundle]);
  const nodes = useMemo(() => bundle?.sensors.nodes ?? [], [bundle]);
  const wards = useMemo(() => bundle?.wards.wards ?? [], [bundle]);
  const priorities = useMemo(() => bundle?.priorities.priorities ?? [], [bundle]);
  const recommendations = useMemo(
    () => bundle?.recommendations.recommendations ?? [],
    [bundle]
  );

  const selectedIncident: IncidentItem | null = useMemo(() => {
    if (incidents.length === 0) return null;
    if (selectedIncidentId) {
      const exact = incidents.find((i) => i.id === selectedIncidentId);
      if (exact) return exact;
    }
    return incidents.find((i) => i.status !== "resolved") ?? incidents[0] ?? null;
  }, [incidents, selectedIncidentId]);

  const linkedNode = useMemo(() => {
    if (!selectedIncident) return null;
    return nodes.find((n) => n.id === selectedIncident.node_id) ?? null;
  }, [nodes, selectedIncident]);

  const linkedWard = useMemo(() => {
    if (!selectedIncident) return null;
    return wards.find((w) => w.id === selectedIncident.ward_id) ?? null;
  }, [wards, selectedIncident]);

  const linkedPriority = useMemo(() => {
    if (!selectedIncident) return null;
    return priorities.find((p) => p.incident_id === selectedIncident.id) ?? null;
  }, [priorities, selectedIncident]);

  const linkedRecs = useMemo(() => {
    if (!selectedIncident) return [];
    return recommendations.filter((r) => r.incident_id === selectedIncident.id);
  }, [recommendations, selectedIncident]);

  const topRec = linkedRecs[0] ?? null;

  const canSeeEquityRankings = user?.role !== "field_crew";
  const canApprove = hasPermission("incidents:approve") || hasPermission("repairs:manage_all");
  const canUpdateStatus = hasPermission("repairs:update_status");

  const isAquaModel = linkedPriority?.scoring_model === "aquasentinel-equity-v1";
  const breakdownItems = linkedPriority
    ? [
        {
          label: isAquaModel ? "Human Impact" : "Vulnerable Pop.",
          value: linkedPriority.equity_breakdown.vulnerable_population_score,
          barColor: "#1675D1",
        },
        {
          label: isAquaModel ? "Detection Rel." : "Critical Sites",
          value: linkedPriority.equity_breakdown.critical_facilities_score,
          barColor: "#56B8F5",
        },
        {
          label: isAquaModel ? "Duration" : "Water Scarcity",
          value: linkedPriority.equity_breakdown.water_scarcity_exposure,
          barColor: "#06264B",
        },
        {
          label: isAquaModel ? "Water Loss" : "Hydraulic Loss",
          value: linkedPriority.equity_breakdown.hydraulic_loss_severity,
          barColor: "#D97706",
        },
      ]
    : [];

  const volumeMethod = linkedPriority?.comparison_methods.find((m) => m.method === "flow_loss_only");
  const severityMethod = linkedPriority?.comparison_methods.find((m) => m.method === "severity_only");

  const runAckAction = async (targetStatus: "acknowledged" | "investigating" | "resolved") => {
    if (!selectedIncident) return;
    setBusyAction(targetStatus);
    setFeedback(null);
    try {
      await acknowledgeIncident(
        selectedIncident.id,
        targetStatus,
        `Updated to '${targetStatus}' from Guided Incident Walkthrough.`
      );
      setFeedback({
        kind: "success",
        text: isOfflineActive
          ? `Incident ${selectedIncident.id} marked '${targetStatus}' in IndexedDB offline queue (auto-syncs on reconnect).`
          : `Incident ${selectedIncident.id} updated to '${targetStatus}' and recorded in SQLite.`,
      });
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to update incident status.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const runApproveDispatch = async () => {
    if (!selectedIncident) return;
    setBusyAction("approve");
    setFeedback(null);
    try {
      const updated = await apiClient.approveIncident(selectedIncident.id);
      await syncNow();
      setFeedback({
        kind: "success",
        text: `Repair dispatch approved for ${updated.incident.title} (${updated.incident.status}).`,
      });
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to approve repair dispatch.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const runRepairStatus = async (status: "in_progress" | "resolved") => {
    if (!selectedIncident) return;
    setBusyAction(status);
    setFeedback(null);
    try {
      if (isOfflineActive) {
        await acknowledgeIncident(
          selectedIncident.id,
          status === "in_progress" ? "investigating" : "resolved",
          `Field status '${status}' queued offline from Guided Walkthrough.`
        );
        setFeedback({
          kind: "success",
          text: `Queued '${status.replaceAll("_", " ")}' update in offline IndexedDB outbox.`,
        });
        return;
      }
      const updated = await apiClient.updateRepairStatus(
        selectedIncident.id,
        status,
        status === "in_progress"
          ? "Field crew started valve isolation and repair."
          : "Leak repaired and line pressure verified nominal."
      );
      await syncNow();
      setFeedback({
        kind: "success",
        text: `Status updated to '${updated.incident.status.replaceAll("_", " ")}' for ${updated.incident.title}.`,
      });
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to update repair status.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  if (!selectedIncident) {
    return null;
  }

  const currentStageIndex = getLifecycleIndex(selectedIncident.status);
  const isResolved = selectedIncident.status === "resolved";

  return (
    <section
      id="incident-walkthrough"
      aria-labelledby="demo-flow-heading"
      className="rounded-2xl bg-white border border-[#DCE7F4] p-5 sm:p-6 shadow-[0_10px_28px_rgba(6,38,75,0.08)] space-y-5"
    >
      {/* Header + Incident Selector */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EAF4FC] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#06264B] px-2.5 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-[#56B8F5]">
              Interactive Walkthrough · DEMO / SIMULATED
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${getSeverityStyle(
                selectedIncident.severity
              )}`}
            >
              {selectedIncident.severity}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${getStatusStyle(
                selectedIncident.status
              )}`}
            >
              {selectedIncident.status.replaceAll("_", " ")}
            </span>
          </div>
          <h2
            id="demo-flow-heading"
            className="text-base sm:text-lg font-bold text-[#06264B] mt-2"
          >
            End-to-End Incident Flow: Detection → Equity Ranking → Repair Recommendation
          </h2>
          <p className="text-xs text-[#627D98] mt-0.5">
            Select any simulated incident below (or click a map node / alert) to trace sensor telemetry, equity scoring, crew advisory, and live status updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onInspectIncident(selectedIncident.id)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAF4FC] hover:bg-[#DCE7F4] border border-[#B8D4EE] px-3 py-1.5 text-xs font-semibold text-[#1675D1] transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Open Dossier Modal</span>
          </button>
          <Link
            href={`/incidents/${encodeURIComponent(selectedIncident.id)}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1675D1] hover:bg-[#1362B0] px-3 py-1.5 text-xs font-semibold text-white transition-colors"
          >
            <span>Full Audit Page</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Simulated Incident Selector Pills */}
      <div
        className="flex flex-wrap items-center gap-2"
        role="tablist"
        aria-label="Select simulated incident to trace"
      >
        {incidents.map((inc) => {
          const isSelected = inc.id === selectedIncident.id;
          return (
            <button
              key={inc.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                onSelectIncident(inc.id);
                setFeedback(null);
              }}
              className={`rounded-xl border px-3 py-2 text-left text-xs transition-all flex items-center gap-2 ${
                isSelected
                  ? "bg-[#06264B] text-white border-[#06264B] shadow-sm"
                  : "bg-[#F4F7FA] text-[#06264B] border-[#DCE7F4] hover:bg-[#EAF4FC] hover:border-[#B8D4EE]"
              }`}
            >
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-mono font-bold ${
                  isSelected
                    ? "bg-[#1675D1] text-white"
                    : "bg-white border border-[#DCE7F4] text-[#1675D1]"
                }`}
              >
                #{inc.priority_rank ?? "—"}
              </span>
              <span className="font-semibold truncate max-w-[180px]">{inc.ward_name}</span>
              <span
                className={`text-[10px] font-mono uppercase ${
                  isSelected ? "text-[#56B8F5]" : "text-[#627D98]"
                }`}
              >
                {inc.status}
              </span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-2.5 text-xs font-medium flex items-center justify-between gap-2 ${
            feedback.kind === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          <span>{feedback.text}</span>
          <Link
            href={`/incidents/${encodeURIComponent(selectedIncident.id)}`}
            className="shrink-0 font-semibold underline"
          >
            View Audit Log →
          </Link>
        </div>
      )}

      {/* 5 Connected Pipeline Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5">
        {/* Step 1: Simulated Leak Alert */}
        <article className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-4 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#1675D1]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1675D1] text-white text-[10px]">
                  1
                </span>
                SIMULATED LEAK
              </span>
              <Warning className="w-4 h-4 text-red-600" weight="fill" />
            </div>
            <h3 className="text-xs font-bold text-[#06264B] leading-snug">
              {selectedIncident.title}
            </h3>
            <p className="text-[11px] text-[#334E68]">
              {selectedIncident.ward_name} ·{" "}
              <span className="font-mono font-semibold text-red-700">
                {selectedIncident.estimated_loss_lph.toLocaleString()} L/hr loss
              </span>
            </p>
            <div className="rounded-lg bg-white border border-[#DCE7F4] p-2.5 space-y-1 text-[11px] text-[#334E68]">
              <div className="flex justify-between gap-2">
                <span>Affected Residents</span>
                <span className="font-mono font-semibold text-[#06264B]">
                  {selectedIncident.affected_population.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Critical Facilities</span>
                <span className="font-mono font-semibold text-[#06264B]">
                  {linkedWard?.critical_facilities_count ?? "—"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Active Duration</span>
                <span className="font-mono font-semibold text-[#06264B]">
                  {formatDuration(selectedIncident.duration_minutes)}
                </span>
              </div>
            </div>
          </div>
          <Link
            href="/live-map"
            className="text-[11px] font-semibold text-[#1675D1] hover:underline inline-flex items-center gap-1"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Open Live Pipeline Map</span>
          </Link>
        </article>

        {/* Step 2: Detection Evidence */}
        <article className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-4 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#1675D1]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1675D1] text-white text-[10px]">
                  2
                </span>
                DETECTION EVIDENCE
              </span>
              <Pulse className="w-4 h-4 text-[#1675D1]" weight="bold" />
            </div>
            <p className="text-xs font-bold text-[#06264B]">
              Node {selectedIncident.node_id}
              {linkedNode ? ` · ${linkedNode.name}` : ""}
            </p>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-lg bg-white border border-[#DCE7F4] p-2">
                <span className="text-[#627D98] block">Flow Rate</span>
                <span className="font-mono font-bold text-[#06264B]">
                  {linkedNode?.latest_reading
                    ? `${linkedNode.latest_reading.flow_lps.toFixed(1)} L/s`
                    : "—"}
                </span>
              </div>
              <div className="rounded-lg bg-white border border-[#DCE7F4] p-2">
                <span className="text-[#627D98] block">Pressure</span>
                <span className="font-mono font-bold text-[#06264B]">
                  {linkedNode?.latest_reading
                    ? `${linkedNode.latest_reading.pressure_bar.toFixed(2)} bar`
                    : "—"}
                </span>
              </div>
            </div>
            <div className="rounded-lg bg-[#FFFBEB] border border-[#FDE68A] p-2.5 text-[11px] text-amber-950 space-y-1">
              <div className="flex items-center justify-between font-semibold">
                <span>Leak Confidence</span>
                <span className="font-mono">
                  {(selectedIncident.leak_likelihood * 100).toFixed(0)}%
                </span>
              </div>
              <p className="leading-snug text-[11px]">
                {linkedNode?.latest_reading?.anomaly_reason ??
                  "Pressure residual & flow divergence detected (Simulated)."}
              </p>
            </div>
            {linkedNode?.latest_reading?.observed_at && (
              <p className="text-[10px] font-mono text-[#627D98]">
                Observed: {formatShortTime(linkedNode.latest_reading.observed_at)}
              </p>
            )}
          </div>
          <Link
            href="/leak-detection"
            className="text-[11px] font-semibold text-[#1675D1] hover:underline inline-flex items-center gap-1"
          >
            <Drop className="w-3.5 h-3.5" />
            <span>Inspect Sensor &amp; Residuals</span>
          </Link>
        </article>

        {/* Step 3: Equity Ranking */}
        <article className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-4 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#1675D1]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1675D1] text-white text-[10px]">
                  3
                </span>
                EQUITY RANKING
              </span>
              <Scales className="w-4 h-4 text-[#1675D1]" weight="duotone" />
            </div>

            {linkedPriority ? (
              <>
                <div className="flex items-baseline justify-between">
                  <span className="text-lg font-bold font-mono text-[#06264B]">
                    Rank #{linkedPriority.priority_rank}
                  </span>
                  <span className="text-xs font-mono font-bold text-[#1675D1]">
                    {linkedPriority.priority_score.toFixed(1)} / 100
                  </span>
                </div>

                <div className="space-y-1.5">
                  {breakdownItems.map((b) => (
                    <div key={b.label} className="space-y-0.5 text-[10px]">
                      <div className="flex justify-between text-[#334E68]">
                        <span>{b.label}</span>
                        <span className="font-mono font-semibold">{b.value.toFixed(1)}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#DCE7F4] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, (b.value / 35) * 100)}%`,
                            backgroundColor: b.barColor,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {(volumeMethod || severityMethod) && (
                  <p className="rounded-lg bg-white border border-[#DCE7F4] px-2.5 py-1.5 text-[10px] text-[#334E68]">
                    {volumeMethod ? `vs Volume-Only: #${volumeMethod.rank}` : ""}
                    {volumeMethod && severityMethod ? " · " : ""}
                    {severityMethod ? `vs Severity-Only: #${severityMethod.rank}` : ""}
                  </p>
                )}
              </>
            ) : (
              <div className="rounded-lg bg-white border border-[#DCE7F4] p-3 text-[11px] text-[#334E68] space-y-1">
                <p className="font-semibold text-[#06264B]">
                  Impact Score: {selectedIncident.human_impact_score.toFixed(1)} / 100
                </p>
                <p className="text-[#627D98]">
                  {canSeeEquityRankings
                    ? "Equity score awaits engine synchronization."
                    : "City-wide comparative priority rankings are scoped to City & Ward Engineers."}
                </p>
              </div>
            )}
          </div>
          {canSeeEquityRankings ? (
            <Link
              href="/impact"
              className="text-[11px] font-semibold text-[#1675D1] hover:underline inline-flex items-center gap-1"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Compare vs FIFO Ranking</span>
            </Link>
          ) : (
            <span className="text-[11px] text-[#627D98]">Assigned task priority context</span>
          )}
        </article>

        {/* Step 4: Advisory Repair Recommendation */}
        <article className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-4 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#1675D1]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1675D1] text-white text-[10px]">
                  4
                </span>
                CREW ADVISORY
              </span>
              <Wrench className="w-4 h-4 text-amber-600" weight="duotone" />
            </div>

            {topRec ? (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-[#06264B]">{topRec.team_name}</h3>
                    <p className="text-[10px] text-[#627D98]">
                      {topRec.specialty.replaceAll("_", " ")}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase ${getStatusStyle(
                      topRec.availability_status
                    )}`}
                  >
                    {topRec.availability_status.replace("_", " ")}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                  <div className="rounded-lg bg-white border border-[#DCE7F4] p-1.5">
                    <span className="text-[#627D98] block">Match</span>
                    <span className="font-mono font-bold text-[#06264B]">
                      {(topRec.skill_match_score * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="rounded-lg bg-white border border-[#DCE7F4] p-1.5">
                    <span className="text-[#627D98] block">Distance</span>
                    <span className="font-mono font-bold text-[#06264B]">
                      {topRec.distance_km.toFixed(1)} km
                    </span>
                  </div>
                  <div className="rounded-lg bg-white border border-[#DCE7F4] p-1.5">
                    <span className="text-[#627D98] block">ETA</span>
                    <span className="font-mono font-bold text-[#1675D1]">
                      ~{topRec.estimated_eta_min}m
                    </span>
                  </div>
                </div>

                <div className="rounded-lg bg-[#EAF4FC] border border-[#B8D4EE] px-2.5 py-1.5 text-[10px] text-[#06264B]">
                  <span className="font-semibold block">
                    Advisory Only · No Auto-Dispatch
                    {topRec.data_source === "srujan_engine" ? " · Estimated (demo)" : ""}
                  </span>
                  <span className="text-[#334E68] line-clamp-2 mt-0.5 block">
                    {topRec.rationale}
                  </span>
                </div>
              </>
            ) : (
              <div className="rounded-lg bg-white border border-[#DCE7F4] p-3 text-[11px] text-[#627D98]">
                No repair crew advisory linked to this incident in current scope.
              </div>
            )}
          </div>
          <Link
            href="/repairs"
            className="text-[11px] font-semibold text-[#1675D1] hover:underline inline-flex items-center gap-1"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Open Repair Advisories</span>
          </Link>
        </article>

        {/* Step 5: Repair Status Update */}
        <article className="rounded-xl bg-[#EAF4FC]/70 border border-[#B8D4EE] p-4 flex flex-col justify-between gap-3">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#06264B]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#06264B] text-white text-[10px]">
                  5
                </span>
                REPAIR STATUS
              </span>
              <CheckCircle className="w-4 h-4 text-emerald-600" weight="fill" />
            </div>

            {/* 4-Step Lifecycle Progress */}
            <div className="space-y-1">
              {LIFECYCLE_STEPS.map((step, idx) => {
                const reached = idx <= currentStageIndex;
                return (
                  <div
                    key={step.key}
                    className={`flex items-center justify-between rounded-md px-2.5 py-1 text-[10px] font-semibold border ${
                      reached
                        ? "bg-[#1675D1] text-white border-[#1675D1]"
                        : "bg-white text-[#627D98] border-[#DCE7F4]"
                    }`}
                  >
                    <span>
                      {idx + 1}. {step.label}
                    </span>
                    <span className="text-[9px] uppercase">
                      {reached ? "Done" : "Pending"}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Action Buttons */}
            <div className="space-y-1.5 pt-1">
              <button
                type="button"
                disabled={busyAction !== null || selectedIncident.status !== "active"}
                onClick={() => void runAckAction("acknowledged")}
                className="w-full rounded-lg bg-white hover:bg-[#F4F7FA] border border-[#B8D4EE] px-2.5 py-1.5 text-[11px] font-semibold text-[#06264B] disabled:opacity-45 transition-colors"
              >
                {busyAction === "acknowledged" ? "Acknowledging..." : "1. Acknowledge Alert"}
              </button>

              {canApprove && (
                <button
                  type="button"
                  disabled={
                    busyAction !== null ||
                    isOfflineActive ||
                    selectedIncident.status === "investigating" ||
                    isResolved
                  }
                  onClick={() => void runApproveDispatch()}
                  className="w-full rounded-lg bg-[#1675D1] hover:bg-[#1362B0] px-2.5 py-1.5 text-[11px] font-semibold text-white disabled:opacity-45 transition-colors"
                >
                  {busyAction === "approve" ? "Approving..." : "2. Approve Crew Dispatch"}
                </button>
              )}

              {canUpdateStatus && (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={
                      busyAction !== null ||
                      selectedIncident.status === "investigating" ||
                      isResolved
                    }
                    onClick={() => void runRepairStatus("in_progress")}
                    className="rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-1.5 text-[10px] font-semibold text-amber-800 disabled:opacity-45 transition-colors"
                  >
                    {busyAction === "in_progress" ? "Saving..." : "In Progress"}
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null || isResolved}
                    onClick={() => void runRepairStatus("resolved")}
                    className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2 py-1.5 text-[10px] font-semibold text-white disabled:opacity-45 transition-colors"
                  >
                    {busyAction === "resolved" ? "Saving..." : "Mark Resolved"}
                  </button>
                </div>
              )}
            </div>
          </div>

          <Link
            href={`/incidents/${encodeURIComponent(selectedIncident.id)}`}
            className="text-[11px] font-semibold text-[#1675D1] hover:underline inline-flex items-center gap-1"
          >
            <span>Verify Audit Timeline</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </article>
      </div>
    </section>
  );
}
