"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle,
  MapPin,
  Medal,
  ShieldWarning,
  Timer,
  Wrench,
} from "@phosphor-icons/react";
import { apiClient } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { useSync } from "@/lib/sync-manager";
import { getStatusStyle } from "@/lib/formatters";

export function RecommendationsPanel() {
  const { hasPermission } = useAuth();
  const { bundle, syncNow } = useSync();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);
  const data = bundle?.recommendations;
  const items = useMemo(() => data?.recommendations ?? [], [data]);
  const incidentStatusById = useMemo(() => {
    const map = new Map<string, string>();
    for (const inc of bundle?.incidents.incidents ?? []) {
      map.set(inc.id, inc.status);
    }
    return map;
  }, [bundle]);
  const canApprove =
    hasPermission("incidents:approve") || hasPermission("repairs:manage_all");
  const canUpdateStatus = hasPermission("repairs:update_status");

  const handleApprove = async (incidentId: string) => {
    setBusyId(incidentId);
    setActionErr(null);
    setActionMsg(null);
    try {
      const res = await apiClient.approveIncident(incidentId);
      setActionMsg(`Approved repair plan for ${res.incident.title} (${res.incident.status}).`);
      await syncNow();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : "Failed to approve dispatch");
    } finally {
      setBusyId(null);
    }
  };

  const handleRepairStatus = async (
    incidentId: string,
    status: "in_progress" | "resolved"
  ) => {
    setBusyId(incidentId);
    setActionErr(null);
    setActionMsg(null);
    try {
      const res = await apiClient.updateRepairStatus(
        incidentId,
        status,
        status === "in_progress"
          ? "Crew dispatched and isolation valve check started"
          : "Pipe repair sealed and pressure stabilized"
      );
      setActionMsg(`Updated ${res.incident.title} status to ${res.incident.status.replaceAll("_", " ")}.`);
      await syncNow();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : "Failed to update repair status");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section aria-labelledby="repairs-heading" className="aqua-card aqua-section-isolated p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="repairs-heading" className="text-base font-semibold tracking-tight text-[#06264B]">
            Repair Team Recommendations
          </h2>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Skill compatibility, availability status, and distance-based repair planning guidance (DEMO / SIMULATED)
          </p>
        </div>

        <span
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
          style={{
            backgroundColor: "var(--accent-blue-soft)",
            borderColor: "var(--border-strong)",
            color: "var(--accent-blue)",
          }}
        >
          <ShieldWarning className="h-3.5 w-3.5" />
          Advisory Only · Non-Dispatched
        </span>
      </div>

      {data?.advisory_notice && (
        <div
          className="mb-4 rounded-xl border px-4 py-2.5 text-xs"
          style={{
            backgroundColor: "var(--bg-inset)",
            borderColor: "var(--border-strong)",
            color: "var(--text-secondary)",
          }}
        >
          <strong>Decision-Support Notice:</strong> {data.advisory_notice}
        </div>
      )}

      {actionMsg && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {actionMsg}
        </div>
      )}
      {actionErr && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
          {actionErr}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {items.map((rec) => (
          <article
            key={rec.id}
            className="flex flex-col justify-between gap-3 rounded-xl border p-4"
            style={{
              backgroundColor: "var(--bg-inset)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1675D1]">
                    Priority #{rec.priority_rank ?? "—"} · {rec.ward_name}
                  </span>
                  <h3 className="mt-0.5 text-sm font-semibold text-[#06264B]">{rec.team_name}</h3>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    Target: {rec.incident_title}
                  </p>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${getStatusStyle(
                    rec.availability_status
                  )}`}
                >
                  {rec.availability_status.replace("_", " ")}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                <div
                  className="rounded-lg p-2"
                  style={{ backgroundColor: "var(--bg-surface)" }}
                >
                  <span className="flex items-center gap-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                    <Medal className="h-3 w-3 text-[#1675D1]" />
                    Skill Match
                  </span>
                  <span className="mt-0.5 block font-bold tabular-nums text-[#06264B]">
                    {(rec.skill_match_score * 100).toFixed(0)}%
                  </span>
                  {rec.data_source === "srujan_engine" && (
                    <span className="mt-0.5 block text-[10px]" style={{ color: "var(--text-muted)" }}>
                      Estimated (demo)
                    </span>
                  )}
                </div>

                <div
                  className="rounded-lg p-2"
                  style={{ backgroundColor: "var(--bg-surface)" }}
                >
                  <span className="flex items-center gap-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                    <MapPin className="h-3 w-3 text-[#1675D1]" />
                    Distance
                  </span>
                  <span className="mt-0.5 block font-bold tabular-nums text-[#06264B]">
                    {rec.distance_km.toFixed(1)} km
                  </span>
                  {rec.data_source === "srujan_engine" && (
                    <span className="mt-0.5 block text-[10px]" style={{ color: "var(--text-muted)" }}>
                      Estimated (demo)
                    </span>
                  )}
                </div>

                <div
                  className="rounded-lg p-2"
                  style={{ backgroundColor: "var(--bg-surface)" }}
                >
                  <span className="flex items-center gap-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                    <Timer className="h-3 w-3 text-amber-600" />
                    Est. ETA
                  </span>
                  <span className="mt-0.5 block font-bold tabular-nums text-[#06264B]">
                    {rec.estimated_eta_min} min
                  </span>
                  {rec.data_source === "srujan_engine" && (
                    <span className="mt-0.5 block text-[10px]" style={{ color: "var(--text-muted)" }}>
                      Estimated (demo)
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t pt-2.5 text-xs" style={{ borderColor: "var(--border-subtle)" }}>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1" style={{ color: "var(--text-secondary)" }}>
                  <Wrench className="h-3.5 w-3.5 text-[#1675D1]" />
                  Specialty: {rec.specialty.replaceAll("_", " ")}
                </span>
                <span className="rounded bg-[#EAF4FC] border border-[#B8D4EE] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#1675D1]">
                  {rec.advisory_only ? "Recommended (No Auto-Dispatch)" : "Assigned"}
                </span>
              </div>
              <p style={{ color: "var(--text-muted)" }}>{rec.rationale}</p>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <Link
                  href={`/incidents/${encodeURIComponent(rec.incident_id)}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DCE7F4] bg-white px-2.5 py-1 text-xs font-semibold text-[#06264B] hover:bg-[#EAF4FC]"
                >
                  <span>Leak Dossier</span>
                </Link>
                {canApprove && (
                  <button
                    type="button"
                    disabled={
                      busyId === rec.incident_id ||
                      incidentStatusById.get(rec.incident_id) === "investigating" ||
                      incidentStatusById.get(rec.incident_id) === "resolved"
                    }
                    onClick={() => void handleApprove(rec.incident_id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1675D1] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#1362B0] disabled:opacity-50"
                  >
                    <CheckCircle className="h-3.5 w-3.5" />
                    <span>
                      {incidentStatusById.get(rec.incident_id) === "investigating"
                        ? "Dispatch Approved"
                        : "Approve Dispatch"}
                    </span>
                  </button>
                )}
                {canUpdateStatus && (
                  <>
                    <button
                      type="button"
                      disabled={
                        busyId === rec.incident_id ||
                        incidentStatusById.get(rec.incident_id) === "investigating" ||
                        incidentStatusById.get(rec.incident_id) === "resolved"
                      }
                      onClick={() => void handleRepairStatus(rec.incident_id, "in_progress")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                    >
                      <Wrench className="h-3.5 w-3.5" />
                      <span>Mark In Progress</span>
                    </button>
                    <button
                      type="button"
                      disabled={
                        busyId === rec.incident_id ||
                        incidentStatusById.get(rec.incident_id) === "resolved"
                      }
                      onClick={() => void handleRepairStatus(rec.incident_id, "resolved")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                    >
                      <CheckCircle className="h-3.5 w-3.5" />
                      <span>Mark Resolved</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
