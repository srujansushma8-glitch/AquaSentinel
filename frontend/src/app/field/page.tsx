"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowSquareOut,
  CheckCircle,
  ClipboardText,
  HardHat,
  MapPin,
  Wrench,
} from "@phosphor-icons/react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { OperationsPageLayout } from "@/components/layout/OperationsPageLayout";
import { apiClient } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { useSync } from "@/lib/sync-manager";

const SAFETY_CHECKLIST = [
  "Confirm upstream pressure gauge stabilizes within tolerance",
  "Isolate adjacent sector valve prior to trench inspection",
  "Verify hospital and school bypass supply continuity",
  "Pressure test repaired joint before closing backfill",
];

function FieldConsoleContent() {
  const { user } = useAuth();
  const { bundle, syncNow } = useSync();
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const incidents = useMemo(() => bundle?.incidents.incidents ?? [], [bundle]);
  const nodeById = useMemo(() => {
    const map = new Map<string, { lat: number; lng: number }>();
    for (const node of bundle?.sensors.nodes ?? []) {
      map.set(node.id, { lat: node.lat, lng: node.lng });
    }
    return map;
  }, [bundle]);

  const toggleStep = (incidentId: string, stepIndex: number) => {
    const key = `${incidentId}:${stepIndex}`;
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const updateStatus = async (
    incidentId: string,
    status: "in_progress" | "resolved"
  ) => {
    setBusyId(incidentId);
    setFeedback(null);
    setError(null);
    try {
      const updated = await apiClient.updateRepairStatus(
        incidentId,
        status,
        status === "in_progress"
          ? "Field crew arrived onsite and began repair steps"
          : "Field crew sealed pipe leak and verified baseline pressure"
      );
      setFeedback(
        `Updated ${updated.incident.title} to ${updated.incident.status.replaceAll("_", " ")}.`
      );
      await syncNow();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update repair task status."
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <OperationsPageLayout
      title="Field Engineer & Crew Console"
      subtitle="Mobile ready repair work orders, isolation safety checklists, site navigation links, and real time field status updates."
    >
      {/* Crew Identity Header Card */}
      <div className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/30 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#0F1A2E] border border-[#00D4FF]/40 flex items-center justify-center">
            <HardHat className="w-6 h-6 text-[#00D4FF]" weight="duotone" />
          </div>
          <div>
            <p className="title-3 text-white">
              {user?.full_name ?? "Field Operator"} · {user?.role_label}
            </p>
            <p className="caption-4 font-mono text-[#00D4FF]">
              Assigned Scope:{" "}
              {user?.assigned_team_id ?? user?.assigned_ward_id ?? "City Wide Access"}
            </p>
          </div>
        </div>

        <span className="caption-3 font-mono rounded-full bg-[#0F1A2E] border border-[#1E90FF]/30 px-4 py-1 text-slate-300">
          {incidents.length} Assigned Work Order(s)
        </span>
      </div>

      {feedback && (
        <div className="rounded-2xl bg-[#112A27] border border-[#22C55E] px-4 py-3 body-6 text-emerald-200">
          {feedback}
        </div>
      )}

      {error && (
        <div className="rounded-2xl bg-[#2B1622] border border-[#FF5A5F] px-4 py-3 body-6 text-rose-200">
          {error}
        </div>
      )}

      {incidents.length === 0 ? (
        <div className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 p-10 text-center space-y-3">
          <ClipboardText className="w-8 h-8 text-[#00D4FF] mx-auto" />
          <h2 className="heading-6 text-white">No Active Work Orders</h2>
          <p className="body-6 text-slate-400 max-w-md mx-auto">
            Your crew queue has zero open repairs at this moment. Trigger Sync Now
            to fetch newly approved dispatches.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {incidents.map((inc) => {
            const coords = nodeById.get(inc.node_id);
            const mapsHref = coords
              ? `https://maps.google.com/?q=${coords.lat},${coords.lng}`
              : "/live-map";

            return (
              <article
                key={inc.id}
                className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/30 p-6 flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="caption-4 font-mono text-[#00D4FF] block">
                        Priority #{inc.priority_rank ?? 1} · {inc.ward_name}
                      </span>
                      <h2 className="heading-6 text-white mt-1">{inc.title}</h2>
                    </div>

                    <span className="rounded-full bg-[#0F1A2E] border border-[#1E90FF]/35 px-3 py-1 caption-4 font-mono text-white">
                      {inc.status.replaceAll("_", " ")}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-3">
                      <span className="caption-5 text-slate-400 block">
                        Estimated Loss
                      </span>
                      <span className="title-4 font-mono text-[#FF5A5F]">
                        {inc.estimated_loss_lph.toLocaleString()} L/hr
                      </span>
                    </div>
                    <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-3">
                      <span className="caption-5 text-slate-400 block">
                        Affected People
                      </span>
                      <span className="title-4 font-mono text-white">
                        {inc.affected_population.toLocaleString()}
                      </span>
                    </div>
                    <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-3">
                      <span className="caption-5 text-slate-400 block">
                        Node Target
                      </span>
                      <span className="title-4 font-mono text-[#00D4FF]">
                        {inc.node_id}
                      </span>
                    </div>
                  </div>

                  {/* Step by step field checklist */}
                  <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-4 space-y-3">
                    <p className="caption-3 text-white flex items-center gap-2">
                      <ClipboardText className="w-4 h-4 text-[#00D4FF]" />
                      <span>Field Valve &amp; Isolation Checklist</span>
                    </p>
                    <div className="space-y-2">
                      {SAFETY_CHECKLIST.map((step, sIdx) => {
                        const checked = Boolean(checkedSteps[`${inc.id}:${sIdx}`]);
                        return (
                          <label
                            key={step}
                            htmlFor={`checklist-${inc.id}-${sIdx}`}
                            className="flex items-start gap-3 cursor-pointer caption-2 text-slate-300"
                          >
                            <input
                              id={`checklist-${inc.id}-${sIdx}`}
                              name={`checklist-${inc.id}-${sIdx}`}
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleStep(inc.id, sIdx)}
                              className="mt-1 rounded border-[#1E90FF]/40 bg-[#09101D] text-[#22C55E]"
                            />
                            <span className={checked ? "line-through text-slate-500" : ""}>
                              {step}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={mapsHref}
                      target={coords ? "_blank" : undefined}
                      rel={coords ? "noopener noreferrer" : undefined}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/35 px-3 py-2 button-xsm text-[#00D4FF] hover:text-white"
                    >
                      <MapPin className="w-4 h-4" />
                      <span>Site Route</span>
                      {coords && <ArrowSquareOut className="w-3.5 h-3.5" />}
                    </a>
                    <Link
                      href={`/incidents/${encodeURIComponent(inc.id)}`}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/25 px-3 py-2 button-xsm text-slate-200 hover:text-white"
                    >
                      <span>Leak Dossier</span>
                    </Link>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={
                        busyId === inc.id ||
                        inc.status === "investigating" ||
                        inc.status === "resolved"
                      }
                      onClick={() => void updateStatus(inc.id, "in_progress")}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#2D2212] border border-[#F5A524] px-3 py-2 button-xsm text-[#F5A524] disabled:opacity-50"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>
                        {inc.status === "investigating" ? "Repair Active" : "Start Repair"}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === inc.id || inc.status === "resolved"}
                      onClick={() => void updateStatus(inc.id, "resolved")}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#112A27] border border-[#22C55E] px-3 py-2 button-xsm text-[#22C55E] disabled:opacity-50"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>{inc.status === "resolved" ? "Resolved" : "Mark Resolved"}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </OperationsPageLayout>
  );
}

export default function FieldConsolePage() {
  return (
    <AuthGuard allowedRoles={["system_admin", "city_engineer", "ward_engineer", "field_crew"]}>
      <FieldConsoleContent />
    </AuthGuard>
  );
}
