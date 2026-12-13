"use client";

import React, { useEffect, useRef, useState } from "react";
import { X, Clock, ShieldCheck, Wrench } from "lucide-react";
import { apiClient } from "@/lib/api-client";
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
  const { bundle, acknowledgeIncident } = useSync();
  const [detail, setDetail] = useState<IncidentDetailResponse | null>(null);
  const [loadedForId, setLoadedForId] = useState<string | null>(null);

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

  const handleStatusChange = async (newStatus: string) => {
    if (!incidentId) return;
    await acknowledgeIncident(
      incidentId,
      newStatus,
      `Status updated to '${newStatus}' via Incident Dossier.`
    );
    onClose();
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
                Incident Dossier · {incidentId}
              </span>
              <h3 className="mt-0.5 text-base font-semibold text-[#06264B]">
                {activeDetail?.incident.title ?? "Loading incident dossier..."}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#334E68] hover:bg-[#EAF4FC]"
              aria-label="Close incident dossier"
            >
              <X className="h-5 w-5" />
            </button>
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

                {activeDetail.priority && (
                  <div
                    className="rounded-xl border p-4"
                    style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}
                  >
                    <div className="mb-2 flex items-center gap-1.5 font-semibold text-[#1675D1]">
                      <ShieldCheck className="h-4 w-4" />
                      <span>Equity Justification ({activeDetail.priority.scoring_model})</span>
                    </div>
                    <p style={{ color: "var(--text-secondary)" }}>{activeDetail.priority.rationale}</p>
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
              onClick={() => void handleStatusChange("acknowledged")}
              className="rounded-lg border px-3 py-1.5 text-xs font-medium"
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
              onClick={() => void handleStatusChange("investigating")}
              className="rounded-lg border px-3 py-1.5 text-xs font-medium"
              style={{
                backgroundColor: "var(--bg-inset)",
                borderColor: "var(--border-subtle)",
                color: "var(--status-warning)",
              }}
            >
              Mark Investigating
            </button>
            <button
              type="button"
              onClick={() => void handleStatusChange("resolved")}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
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
