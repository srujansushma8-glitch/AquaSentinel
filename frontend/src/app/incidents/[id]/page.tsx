"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  MapPin,
  Scales,
  Warning,
  Wrench,
} from "@phosphor-icons/react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { OperationsPageLayout } from "@/components/layout/OperationsPageLayout";
import { apiClient } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { useSync } from "@/lib/sync-manager";
import { formatShortTime } from "@/lib/formatters";
import type { IncidentDetailResponse } from "@/types/api";

function IncidentDossierContent() {
  const params = useParams();
  const incidentId = typeof params?.id === "string" ? params.id : "";
  const { hasPermission } = useAuth();
  const { syncNow } = useSync();

  const [detail, setDetail] = useState<IncidentDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionNote, setActionNote] = useState<string | null>(null);

  const loadDossier = useCallback(async () => {
    if (!incidentId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getIncidentDetail(incidentId);
      setDetail(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load incident dossier or access is restricted for this role."
      );
    } finally {
      setLoading(false);
    }
  }, [incidentId]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        void loadDossier();
      }
    });
    return () => {
      active = false;
    };
  }, [loadDossier]);

  const handleStatusUpdate = async (status: "in_progress" | "resolved") => {
    if (!incidentId) return;
    setActionBusy(true);
    setActionNote(null);
    try {
      const updated = await apiClient.updateRepairStatus(
        incidentId,
        status,
        status === "in_progress"
          ? "Field crew started valve isolation on feeder main"
          : "Leak repaired and line restored to baseline pressure"
      );
      setDetail(updated);
      setActionNote(`Status updated to ${updated.incident.status.replaceAll("_", " ")}.`);
      await syncNow();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update incident.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleApprove = async () => {
    if (!incidentId) return;
    setActionBusy(true);
    setActionNote(null);
    try {
      const updated = await apiClient.approveIncident(incidentId);
      setDetail(updated);
      setActionNote(`Dispatch approved for ${updated.incident.title}.`);
      await syncNow();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval failed.");
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <OperationsPageLayout
      title={detail ? detail.incident.title : `Leak Dossier · ${incidentId}`}
      subtitle="Full engineering inspection record including hydraulic residuals, human impact breakdown, crew advisories, and event timeline."
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/repairs"
          className="inline-flex items-center gap-2 rounded-lg bg-white border border-[#DCE7F4] px-4 py-2 text-xs font-semibold text-[#06264B] hover:bg-[#EAF4FC] transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-[#1675D1]" />
          <span>Back to Repair Queue</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {(hasPermission("incidents:approve") || hasPermission("repairs:manage_all")) && (
            <button
              type="button"
              disabled={
                actionBusy ||
                !detail ||
                detail.incident.status === "investigating" ||
                detail.incident.status === "resolved"
              }
              onClick={() => void handleApprove()}
              className="rounded-lg bg-[#1675D1] hover:bg-[#1362B0] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              Approve Repair Dispatch
            </button>
          )}
          {hasPermission("repairs:update_status") && (
            <>
              <button
                type="button"
                disabled={
                  actionBusy ||
                  !detail ||
                  detail.incident.status === "investigating" ||
                  detail.incident.status === "resolved"
                }
                onClick={() => void handleStatusUpdate("in_progress")}
                className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-2 text-xs font-semibold text-amber-800 disabled:opacity-50"
              >
                Mark In Progress
              </button>
              <button
                type="button"
                disabled={actionBusy || !detail || detail.incident.status === "resolved"}
                onClick={() => void handleStatusUpdate("resolved")}
                className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs font-semibold text-emerald-700 disabled:opacity-50"
              >
                Mark Resolved
              </button>
            </>
          )}
        </div>
      </div>

      {actionNote && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-medium text-emerald-800">
          {actionNote}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-80 rounded-2xl bg-white border border-[#DCE7F4] animate-pulse" />
          <div className="lg:col-span-5 h-80 rounded-2xl bg-white border border-[#DCE7F4] animate-pulse" />
        </div>
      ) : error || !detail ? (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-6 text-xs font-medium text-red-700">
          {error ?? "Incident details unavailable."}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            <section className="rounded-2xl bg-white border border-[#DCE7F4] p-6 space-y-4 shadow-[0_8px_24px_rgba(6,38,75,0.06)]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Warning className="w-5 h-5 text-red-600" weight="fill" />
                  <h2 className="text-base font-bold text-[#06264B]">Hydraulic Summary</h2>
                </div>
                <span className="rounded-full bg-[#EAF4FC] border border-[#B8D4EE] px-3 py-1 text-xs font-mono font-semibold text-[#1675D1]">
                  {detail.incident.status.replaceAll("_", " ").toUpperCase()}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-3">
                  <span className="text-[11px] text-[#627D98] block">Ward</span>
                  <span className="text-xs font-semibold text-[#06264B]">{detail.ward.name}</span>
                </div>
                <div className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-3">
                  <span className="text-[11px] text-[#627D98] block">Loss Rate</span>
                  <span className="text-xs font-bold font-mono text-red-700">
                    {detail.incident.estimated_loss_lph.toLocaleString()} L/hr
                  </span>
                </div>
                <div className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-3">
                  <span className="text-[11px] text-[#627D98] block">Affected People</span>
                  <span className="text-xs font-bold font-mono text-[#06264B]">
                    {detail.incident.affected_population.toLocaleString()}
                  </span>
                </div>
                <div className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-3">
                  <span className="text-[11px] text-[#627D98] block">Node ID</span>
                  <span className="text-xs font-bold font-mono text-[#1675D1]">
                    {detail.node.id}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-[#334E68]">
                  <MapPin className="w-4 h-4 text-[#1675D1]" />
                  <span>
                    Coordinates: {detail.node.lat.toFixed(5)}, {detail.node.lng.toFixed(5)} · Elevation:{" "}
                    {detail.node.elevation_m} m
                  </span>
                </div>
                <Link
                  href="/live-map"
                  className="text-xs font-semibold text-[#1675D1] hover:underline"
                >
                  Locate on Live Map
                </Link>
              </div>
            </section>

            {/* Priority Breakdown */}
            {detail.priority && (
              <section className="rounded-2xl bg-white border border-[#DCE7F4] p-6 space-y-4 shadow-[0_8px_24px_rgba(6,38,75,0.06)]">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Scales className="w-5 h-5 text-[#1675D1]" weight="duotone" />
                    <h2 className="text-base font-bold text-[#06264B]">Equity Priority Breakdown</h2>
                  </div>
                  <span className="text-lg font-bold font-mono text-[#1675D1]">
                    {detail.priority.priority_score.toFixed(1)} / 100
                  </span>
                </div>

                <p className="text-xs text-[#334E68]">{detail.priority.rationale}</p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    {
                      k:
                        detail.priority.scoring_model === "aquasentinel-equity-v1"
                          ? "Human Impact"
                          : "Vulnerable Pop",
                      v: detail.priority.equity_breakdown.vulnerable_population_score,
                    },
                    {
                      k:
                        detail.priority.scoring_model === "aquasentinel-equity-v1"
                          ? "Detection Reliability"
                          : "Critical Facilities",
                      v: detail.priority.equity_breakdown.critical_facilities_score,
                    },
                    {
                      k:
                        detail.priority.scoring_model === "aquasentinel-equity-v1"
                          ? "Duration"
                          : "Scarcity Exposure",
                      v: detail.priority.equity_breakdown.water_scarcity_exposure,
                    },
                    {
                      k:
                        detail.priority.scoring_model === "aquasentinel-equity-v1"
                          ? "Water Loss"
                          : "Loss Severity",
                      v: detail.priority.equity_breakdown.hydraulic_loss_severity,
                    },
                  ].map((factor) => (
                    <div
                      key={factor.k}
                      className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-3"
                    >
                      <span className="text-[11px] text-[#627D98] block">{factor.k}</span>
                      <span className="text-sm font-bold font-mono text-[#06264B]">
                        {factor.v.toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            {/* Crew Recommendations */}
            <section className="rounded-2xl bg-white border border-[#DCE7F4] p-6 space-y-4 shadow-[0_8px_24px_rgba(6,38,75,0.06)]">
              <div className="flex items-center gap-2">
                <Wrench className="w-5 h-5 text-amber-600" weight="duotone" />
                <h2 className="text-base font-bold text-[#06264B]">Crew Advisories</h2>
              </div>
              {detail.recommendations.length === 0 ? (
                <p className="text-xs text-[#627D98]">
                  No active dispatch advisories assigned to this incident yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {detail.recommendations.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#06264B]">{rec.team_name}</span>
                        <span className="text-xs font-mono font-semibold text-[#1675D1] text-right">
                          ETA {rec.estimated_eta_min} min
                          {rec.data_source === "srujan_engine" && (
                            <span className="block text-[10px] font-sans font-normal text-[#627D98]">
                              Estimated (demo)
                            </span>
                          )}
                        </span>
                      </div>
                      <p className="text-xs text-[#334E68]">{rec.rationale}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* History Log */}
            <section className="rounded-2xl bg-white border border-[#DCE7F4] p-6 space-y-4 shadow-[0_8px_24px_rgba(6,38,75,0.06)]">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-emerald-600" weight="duotone" />
                <h2 className="text-base font-bold text-[#06264B]">Audit Timeline</h2>
              </div>
              <div className="space-y-3">
                {detail.history.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-[#1675D1] font-semibold flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>{h.event_type}</span>
                      </span>
                      <span className="text-[#627D98]">{formatShortTime(h.observed_at)}</span>
                    </div>
                    <p className="text-xs text-[#06264B]">{h.notes}</p>
                    <p className="text-[11px] text-[#627D98]">Actor: {h.actor}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </OperationsPageLayout>
  );
}

export default function IncidentDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#F4F7FA] p-6 space-y-6">
          <div className="h-16 rounded-2xl bg-white border border-[#DCE7F4] animate-pulse" />
          <div className="h-96 rounded-2xl bg-white border border-[#DCE7F4] animate-pulse" />
        </div>
      }
    >
      <AuthGuard allowedRoles={["system_admin", "city_engineer", "ward_engineer", "field_crew"]}>
        <IncidentDossierContent />
      </AuthGuard>
    </Suspense>
  );
}
