"use client";

import React, { Suspense, useEffect, useState } from "react";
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

  const loadDossier = async () => {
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
  };

  useEffect(() => {
    void loadDossier();
  }, [incidentId]);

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
          className="inline-flex items-center gap-2 rounded-xl bg-[#13213A] border border-[#1E90FF]/35 px-4 py-2 button-sm text-slate-200 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4 text-[#00D4FF]" />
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
              className="rounded-xl bg-[#1E90FF] hover:bg-[#339CFF] px-4 py-2 button-sm text-white disabled:opacity-50"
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
                className="rounded-xl bg-[#2D2212] border border-[#F5A524] px-4 py-2 button-sm text-[#F5A524] disabled:opacity-50"
              >
                Mark In Progress
              </button>
              <button
                type="button"
                disabled={actionBusy || !detail || detail.incident.status === "resolved"}
                onClick={() => void handleStatusUpdate("resolved")}
                className="rounded-xl bg-[#112A27] border border-[#22C55E] px-4 py-2 button-sm text-[#22C55E] disabled:opacity-50"
              >
                Mark Resolved
              </button>
            </>
          )}
        </div>
      </div>

      {actionNote && (
        <div className="rounded-2xl bg-[#112A27] border border-[#22C55E] px-4 py-3 body-6 text-emerald-200">
          {actionNote}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-80 rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 animate-pulse" />
          <div className="lg:col-span-5 h-80 rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 animate-pulse" />
        </div>
      ) : error || !detail ? (
        <div className="rounded-2xl bg-[#2B1622] border border-[#FF5A5F] p-6 body-6 text-rose-200">
          {error ?? "Incident details unavailable."}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            <section className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/30 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Warning className="w-5 h-5 text-[#FF5A5F]" weight="fill" />
                  <h2 className="heading-6 text-white">Hydraulic Summary</h2>
                </div>
                <span className="rounded-full bg-[#0F1A2E] border border-[#1E90FF]/35 px-3 py-1 caption-3 font-mono text-[#00D4FF]">
                  {detail.incident.status.replaceAll("_", " ").toUpperCase()}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-3">
                  <span className="caption-5 text-slate-400 block">Ward</span>
                  <span className="title-4 text-white">{detail.ward.name}</span>
                </div>
                <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-3">
                  <span className="caption-5 text-slate-400 block">Loss Rate</span>
                  <span className="title-4 font-mono text-[#FF5A5F]">
                    {detail.incident.estimated_loss_lph.toLocaleString()} L/hr
                  </span>
                </div>
                <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-3">
                  <span className="caption-5 text-slate-400 block">Affected People</span>
                  <span className="title-4 font-mono text-white">
                    {detail.incident.affected_population.toLocaleString()}
                  </span>
                </div>
                <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-3">
                  <span className="caption-5 text-slate-400 block">Node ID</span>
                  <span className="title-4 font-mono text-[#00D4FF]">
                    {detail.node.id}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 caption-2 text-slate-300">
                  <MapPin className="w-4 h-4 text-[#00D4FF]" />
                  <span>
                    Coordinates: {detail.node.lat.toFixed(5)}, {detail.node.lng.toFixed(5)} · Elevation:{" "}
                    {detail.node.elevation_m} m
                  </span>
                </div>
                <Link
                  href="/live-map"
                  className="caption-3 text-[#00D4FF] hover:text-white"
                >
                  Locate on Live Map
                </Link>
              </div>
            </section>

            {/* Priority Breakdown */}
            {detail.priority && (
              <section className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/30 p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Scales className="w-5 h-5 text-[#00D4FF]" weight="duotone" />
                    <h2 className="heading-6 text-white">Equity Priority Breakdown</h2>
                  </div>
                  <span className="heading-5 font-mono text-[#00D4FF]">
                    {detail.priority.priority_score.toFixed(1)} / 100
                  </span>
                </div>

                <p className="body-6 text-slate-300">{detail.priority.rationale}</p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { k: "Vulnerable Pop", v: detail.priority.equity_breakdown.vulnerable_population_score },
                    { k: "Critical Facilities", v: detail.priority.equity_breakdown.critical_facilities_score },
                    { k: "Scarcity Exposure", v: detail.priority.equity_breakdown.water_scarcity_exposure },
                    { k: "Loss Severity", v: detail.priority.equity_breakdown.hydraulic_loss_severity },
                  ].map((factor) => (
                    <div
                      key={factor.k}
                      className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-3"
                    >
                      <span className="caption-5 text-slate-400 block">{factor.k}</span>
                      <span className="title-3 font-mono text-white">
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
            <section className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/30 p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Wrench className="w-5 h-5 text-[#F5A524]" weight="duotone" />
                <h2 className="heading-6 text-white">Crew Advisories</h2>
              </div>
              {detail.recommendations.length === 0 ? (
                <p className="body-6 text-slate-400">
                  No active dispatch advisories assigned to this incident yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {detail.recommendations.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="title-4 text-white">{rec.team_name}</span>
                        <span className="caption-4 font-mono text-[#00D4FF]">
                          ETA {rec.estimated_eta_min} min
                        </span>
                      </div>
                      <p className="caption-2 text-slate-300">{rec.rationale}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* History Log */}
            <section className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/30 p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#22C55E]" weight="duotone" />
                <h2 className="heading-6 text-white">Audit Timeline</h2>
              </div>
              <div className="space-y-3">
                {detail.history.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between caption-4 font-mono">
                      <span className="text-[#00D4FF] flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>{h.event_type}</span>
                      </span>
                      <span className="text-slate-400">{formatShortTime(h.observed_at)}</span>
                    </div>
                    <p className="caption-2 text-slate-200">{h.notes}</p>
                    <p className="caption-5 text-slate-500">Actor: {h.actor}</p>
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
        <div className="min-h-dvh bg-[#0B1220] p-6 space-y-6">
          <div className="h-16 rounded-2xl bg-[#13213A] border border-[#1E90FF]/20 animate-pulse" />
          <div className="h-96 rounded-2xl bg-[#13213A] border border-[#1E90FF]/20 animate-pulse" />
        </div>
      }
    >
      <AuthGuard allowedRoles={["system_admin", "city_engineer", "ward_engineer", "field_crew"]}>
        <IncidentDossierContent />
      </AuthGuard>
    </Suspense>
  );
}
