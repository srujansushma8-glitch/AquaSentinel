"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X, Clock, ShieldCheck, Wrench, Activity, ExternalLink } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { useSync } from "@/lib/sync-manager";
import {
  formatDuration,
  formatUtcDateTime,
  getSeverityStyle,
  getStatusStyle,
} from "@/lib/formatters";
import type { IncidentDetailResponse } from "@/types/api";

interface IncidentDetailModalProps {
  incidentId: string | null;
  onClose: () => void;
}

export function IncidentDetailModal({ incidentId, onClose }: IncidentDetailModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const { hasPermission } = useAuth();
  const { bundle, isOfflineActive, acknowledgeIncident, syncNow } = useSync();
  const [detail, setDetail] = useState<IncidentDetailResponse | null>(null);
  const [loadedForId, setLoadedForId] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<boolean>(false);
  const [actionBanner, setActionBanner] = useState<{ kind: "success" | "error"; text: string } | null>(
    null
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (incidentId) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [incidentId]);

  useEffect(() => {
    if (!incidentId) return;
    let cancelled = false;
    apiClient
      .getIncidentDetail(incidentId)
      .then((res) => {
        if (!cancelled) {
          setDetail(res);
          setLoadedForId(incidentId);
        }
      })
      .catch(() => {
        // Fallback smoothly to cached bundle slices if offline
        if (cancelled || !bundle) return;
        const inc = bundle.incidents.incidents.find((i) => i.id === incidentId);
        const node = inc ? bundle.sensors.nodes.find((n) => n.id === inc.node_id) : undefined;
        const ward = inc ? bundle.wards.wards.find((w) => w.id === inc.ward_id) : undefined;
        const priority =
          bundle.priorities.priorities.find((p) => p.incident_id === incidentId) ?? null;
        const recommendations = bundle.recommendations.recommendations.filter(
          (r) => r.incident_id === incidentId
        );
        if (inc && node && ward) {
          setDetail({
            incident: inc,
            node,
            ward,
            priority,
            recommendations,
            history: [],
          });
          setLoadedForId(incidentId);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [bundle, incidentId]);

  const activeDetail = incidentId && loadedForId === incidentId ? detail : null;
  const loading = Boolean(incidentId) && loadedForId !== incidentId;
  const canApprove = hasPermission("incidents:approve") || hasPermission("repairs:manage_all");
  const canUpdateStatus = hasPermission("repairs:update_status");

  const refreshDossier = async (id: string) => {
    try {
      const latest = await apiClient.getIncidentDetail(id);
      setDetail(latest);
      setLoadedForId(id);
    } catch {
      // Keep local snapshot if offline
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!incidentId) return;
    setActionBusy(true);
    setActionBanner(null);
    try {
      if (newStatus === "investigating" && canApprove && !isOfflineActive) {
        const updated = await apiClient.approveIncident(incidentId);
        setDetail(updated);
        setLoadedForId(incidentId);
        await syncNow();
        setActionBanner({
          kind: "success",
          text: `Dispatch approved and status moved to '${updated.incident.status}'.`,
        });
        return;
      }
      if (
        (newStatus === "in_progress" || newStatus === "resolved") &&
        canUpdateStatus &&
        !isOfflineActive
      ) {
        const updated = await apiClient.updateRepairStatus(
          incidentId,
          newStatus,
          `Status updated to '${newStatus}' via Incident Dossier.`
        );
        setDetail(updated);
        setLoadedForId(incidentId);
        await syncNow();
        setActionBanner({
          kind: "success",
          text: `Status updated to '${updated.incident.status}'.`,
        });
        return;
      }

      await acknowledgeIncident(
        incidentId,
        newStatus,
        `Status updated to '${newStatus}' via Incident Dossier.`
      );
      await refreshDossier(incidentId);
      setActionBanner({
        kind: "success",
        text: isOfflineActive
          ? `Queued status '${newStatus}' in offline IndexedDB queue.`
          : `Status updated to '${newStatus}'.`,
      });
    } catch (err) {
      setActionBanner({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to update incident status.",
      });
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      className="m-auto max-h-[90dvh] w-[min(760px,94vw)] rounded-2xl border p-0 text-left backdrop:bg-slate-950/80"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-strong)",
        color: "var(--text-primary)",
        boxShadow: "var(--shadow-drawer)",
      }}
    >
      {incidentId && (
        <div className="flex max-h-[90dvh] flex-col">
          <div
            className="flex items-start justify-between gap-4 border-b px-5 py-4"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1675D1]">
                Incident Dossier · {incidentId} · DEMO / SIMULATED
              </span>
              <h3 className="mt-0.5 text-base font-semibold text-[#06264B]">
                {activeDetail?.incident.title ?? "Loading incident dossier..."}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={`/incidents/${encodeURIComponent(incidentId)}`}
                onClick={onClose}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DCE7F4] bg-[#F4F7FA] px-2.5 py-1.5 text-xs font-semibold text-[#1675D1] hover:bg-[#EAF4FC]"
              >
                <span>Full Page</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-[#334E68] hover:bg-[#EAF4FC]"
                aria-label="Close incident dossier"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="aqua-scroll space-y-4 p-5 text-xs">
            {loading && !activeDetail ? (
              <div className="h-40 animate-pulse rounded-xl bg-[#F4F7FA]" />
            ) : activeDetail ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase ${getSeverityStyle(
                      activeDetail.incident.severity
                    )}`}
                  >
                    {activeDetail.incident.severity}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase ${getStatusStyle(
                      activeDetail.incident.status
                    )}`}
                  >
                    {activeDetail.incident.status}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 tabular-nums" style={{ borderColor: "var(--border-subtle)" }}>
                    <Clock className="h-3.5 w-3.5 text-[#1675D1]" />
                    Duration: {formatDuration(activeDetail.incident.duration_minutes)}
                  </span>
                  <span className="rounded-full border px-2.5 py-1 tabular-nums" style={{ borderColor: "var(--border-subtle)" }}>
                    Ward: {activeDetail.ward.name}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg border p-3" style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}>
                    <span style={{ color: "var(--text-muted)" }}>Leak Likelihood</span>
                    <p className="mt-1 text-base font-bold tabular-nums">
                      {(activeDetail.incident.leak_likelihood * 100).toFixed(0)}%
                    </p>
                  </div>
                  <div className="rounded-lg border p-3" style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}>
                    <span style={{ color: "var(--text-muted)" }}>Est. Water Loss</span>
                    <p className="mt-1 text-base font-bold tabular-nums">
                      {activeDetail.incident.estimated_loss_lph.toLocaleString()} L/hr
                    </p>
                  </div>
                  <div className="rounded-lg border p-3" style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}>
                    <span style={{ color: "var(--text-muted)" }}>Human Impact</span>
                    <p className="mt-1 text-base font-bold tabular-nums">
                      {activeDetail.incident.human_impact_score.toFixed(1)}
                    </p>
                  </div>
                  <div className="rounded-lg border p-3" style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}>
                    <span style={{ color: "var(--text-muted)" }}>Priority Rank</span>
                    <p className="mt-1 text-base font-bold tabular-nums text-[#1675D1]">
                      #{activeDetail.priority?.priority_rank ?? "—"} ({activeDetail.priority?.priority_score.toFixed(1) ?? "—"})
                    </p>
                  </div>
                </div>

                {actionBanner && (
                  <div
                    role="status"
                    className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                      actionBanner.kind === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {actionBanner.text}
                  </div>
                )}

                <div
                  className="rounded-xl border p-4"
                  style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-semibold text-[#1675D1]">
                      <Activity className="h-4 w-4" />
                      Detection Evidence · Node {activeDetail.node.id}
                    </span>
                    <span className="rounded-full bg-white border border-[#DCE7F4] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#334E68]">
                      {activeDetail.node.sensor_status} · Simulated
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 text-xs mb-2">
                    <div className="rounded-lg bg-white border border-[#DCE7F4] p-2">
                      <span className="text-[10px] text-[#627D98] block">Latest Flow</span>
                      <span className="font-mono font-bold text-[#06264B]">
                        {activeDetail.node.latest_reading
                          ? `${activeDetail.node.latest_reading.flow_lps.toFixed(2)} L/s`
                          : "—"}
                      </span>
                    </div>
                    <div className="rounded-lg bg-white border border-[#DCE7F4] p-2">
                      <span className="text-[10px] text-[#627D98] block">Latest Pressure</span>
                      <span className="font-mono font-bold text-[#06264B]">
                        {activeDetail.node.latest_reading
                          ? `${activeDetail.node.latest_reading.pressure_bar.toFixed(2)} bar`
                          : "—"}
                      </span>
                    </div>
                    <div className="rounded-lg bg-white border border-[#DCE7F4] p-2 col-span-2 sm:col-span-1">
                      <span className="text-[10px] text-[#627D98] block">Observed At</span>
                      <span className="font-mono font-semibold text-[#06264B]">
                        {activeDetail.node.latest_reading
                          ? formatUtcDateTime(activeDetail.node.latest_reading.observed_at)
                          : "—"}
                      </span>
                    </div>
                  </div>
                  {activeDetail.node.latest_reading?.anomaly_reason && (
                    <p className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-amber-950">
                      {activeDetail.node.latest_reading.anomaly_reason}
                    </p>
                  )}
                </div>

                {activeDetail.priority && (
                  <div
                    className="rounded-xl border p-4 space-y-3"
                    style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}
                  >
                    <div className="flex items-center justify-between gap-2 font-semibold text-[#1675D1]">
                      <span className="flex items-center gap-1.5">
                        <ShieldCheck className="h-4 w-4" />
                        Equity Justification ({activeDetail.priority.scoring_model})
                      </span>
                      <span className="font-mono text-[#06264B]">
                        Score {activeDetail.priority.priority_score.toFixed(1)} / 100
                      </span>
                    </div>
                    <p style={{ color: "var(--text-secondary)" }}>{activeDetail.priority.rationale}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        {
                          label:
                            activeDetail.priority.scoring_model === "aquasentinel-equity-v1"
                              ? "Human Impact"
                              : "Vulnerable Pop.",
                          val: activeDetail.priority.equity_breakdown.vulnerable_population_score,
                        },
                        {
                          label:
                            activeDetail.priority.scoring_model === "aquasentinel-equity-v1"
                              ? "Detection Rel."
                              : "Critical Sites",
                          val: activeDetail.priority.equity_breakdown.critical_facilities_score,
                        },
                        {
                          label:
                            activeDetail.priority.scoring_model === "aquasentinel-equity-v1"
                              ? "Duration"
                              : "Scarcity Exposure",
                          val: activeDetail.priority.equity_breakdown.water_scarcity_exposure,
                        },
                        {
                          label:
                            activeDetail.priority.scoring_model === "aquasentinel-equity-v1"
                              ? "Water Loss"
                              : "Loss Severity",
                          val: activeDetail.priority.equity_breakdown.hydraulic_loss_severity,
                        },
                      ].map((f) => (
                        <div
                          key={f.label}
                          className="rounded-lg bg-white border border-[#DCE7F4] p-2"
                        >
                          <span className="text-[10px] text-[#627D98] block">{f.label}</span>
                          <span className="font-mono font-bold text-[#06264B]">
                            {f.val.toFixed(1)}
                          </span>
                        </div>
                      ))}
                    </div>
                    {activeDetail.priority.comparison_methods.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {activeDetail.priority.comparison_methods.map((m) => (
                          <span
                            key={m.method}
                            className="rounded-md bg-white border border-[#DCE7F4] px-2 py-1 text-[11px] font-mono text-[#334E68]"
                          >
                            {m.label}: <strong>#{m.rank}</strong> ({m.score.toFixed(1)})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeDetail.recommendations.length > 0 && (
                  <div
                    className="rounded-xl border p-4"
                    style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-semibold text-[#1675D1]">
                        <Wrench className="h-4 w-4" />
                        Advisory Repair Recommendation
                      </span>
                      <span className="rounded-full bg-[#EAF4FC] border border-[#B8D4EE] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#1675D1]">
                        Advisory Only — Not Dispatched
                      </span>
                    </div>
                    {activeDetail.recommendations.map((rec) => (
                      <div key={rec.id} className="space-y-1">
                        <p className="font-semibold">
                          {rec.team_name} ({rec.availability_status.replace("_", " ")})
                        </p>
                        <p style={{ color: "var(--text-secondary)" }}>
                          Skill Match: {(rec.skill_match_score * 100).toFixed(0)}% · Distance:{" "}
                          {rec.distance_km} km · ETA ~{rec.estimated_eta_min} min
                          {rec.data_source === "srujan_engine" ? " (Estimated (demo))" : ""}
                        </p>
                        <p style={{ color: "var(--text-muted)" }}>{rec.rationale}</p>
                      </div>
                    ))}
                  </div>
                )}

                {activeDetail.history.length > 0 && (
                  <div
                    className="rounded-xl border p-4"
                    style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}
                  >
                    <h4 className="mb-2 font-semibold text-[#06264B]">Incident Timeline</h4>
                    <ul className="space-y-2">
                      {activeDetail.history.map((h) => (
                        <li
                          key={h.id}
                          className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 last:border-0 last:pb-0"
                          style={{ borderColor: "var(--border-subtle)" }}
                        >
                          <div>
                            <span className="font-semibold uppercase text-[#06264B]">
                              {h.event_type}
                            </span>{" "}
                            <span style={{ color: "var(--text-secondary)" }}>— {h.notes}</span>
                          </div>
                          <span className="tabular-nums text-[11px]" style={{ color: "var(--text-muted)" }}>
                            {formatUtcDateTime(h.observed_at)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <p style={{ color: "var(--text-muted)" }}>Incident dossier unavailable.</p>
            )}
          </div>

          <div
            className="flex flex-wrap items-center justify-end gap-2 border-t px-5 py-3.5"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <button
              type="button"
              disabled={actionBusy || !activeDetail || activeDetail.incident.status !== "active"}
              onClick={() => void handleStatusChange("acknowledged")}
              className="rounded-lg border px-3 py-1.5 text-xs font-medium disabled:opacity-45"
              style={{
                backgroundColor: "var(--bg-inset)",
                borderColor: "var(--border-strong)",
                color: "var(--accent-blue)",
              }}
            >
              Mark Acknowledged
            </button>
            <button
              type="button"
              disabled={
                actionBusy ||
                !activeDetail ||
                activeDetail.incident.status === "investigating" ||
                activeDetail.incident.status === "resolved"
              }
              onClick={() =>
                void handleStatusChange(
                  canUpdateStatus && !canApprove ? "in_progress" : "investigating"
                )
              }
              className="rounded-lg border px-3 py-1.5 text-xs font-medium disabled:opacity-45"
              style={{
                backgroundColor: "var(--bg-inset)",
                borderColor: "var(--border-subtle)",
                color: "var(--status-warning)",
              }}
            >
              {canApprove && !isOfflineActive ? "Approve & Investigate" : "Mark Investigating"}
            </button>
            <button
              type="button"
              disabled={actionBusy || !activeDetail || activeDetail.incident.status === "resolved"}
              onClick={() => void handleStatusChange("resolved")}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-45"
              style={{ backgroundColor: "var(--accent-blue)" }}
            >
              Mark Resolved
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
