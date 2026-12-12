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
      <div className="rounded-2xl bg-white border border-[#DCE7F4] p-5 flex flex-wrap items-center justify-between gap-4 shadow-[0_8px_24px_rgba(6,38,75,0.06)]">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#EAF4FC] border border-[#B8D4EE] flex items-center justify-center">
            <HardHat className="w-6 h-6 text-[#1675D1]" weight="duotone" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#06264B]">
              {user?.full_name ?? "Field Operator"} · {user?.role_label}
            </p>
            <p className="text-xs font-mono text-[#1675D1]">
              Assigned Scope:{" "}
              {user?.assigned_team_id ?? user?.assigned_ward_id ?? "City Wide Access"}
            </p>
          </div>
        </div>

        <span className="text-xs font-mono font-semibold rounded-full bg-[#EAF4FC] border border-[#B8D4EE] px-4 py-1 text-[#06264B]">
          {incidents.length} Assigned Work Order(s)
        </span>
      </div>

      {feedback && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-medium text-emerald-800">
          {feedback}
        </div>
      )}

      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {incidents.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#DCE7F4] p-10 text-center space-y-3 shadow-[0_8px_24px_rgba(6,38,75,0.06)]">
          <ClipboardText className="w-8 h-8 text-[#1675D1] mx-auto" />
          <h2 className="text-lg font-bold text-[#06264B]">No Active Work Orders</h2>
          <p className="text-xs text-[#627D98] max-w-md mx-auto">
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
                className="rounded-2xl bg-white border border-[#DCE7F4] p-6 flex flex-col justify-between gap-6 shadow-[0_8px_24px_rgba(6,38,75,0.06)]"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-mono font-semibold text-[#1675D1] block">
                        Priority #{inc.priority_rank ?? 1} · {inc.ward_name}
                      </span>
                      <h2 className="text-base font-bold text-[#06264B] mt-1">{inc.title}</h2>
                    </div>

                    <span className="rounded-full bg-[#EAF4FC] border border-[#B8D4EE] px-3 py-1 text-[11px] font-mono font-semibold text-[#06264B]">
                      {inc.status.replaceAll("_", " ")}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-3">
                      <span className="text-[11px] text-[#627D98] block">
                        Estimated Loss
                      </span>
                      <span className="text-sm font-bold font-mono text-red-700">
                        {inc.estimated_loss_lph.toLocaleString()} L/hr
                      </span>
                    </div>
                    <div className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-3">
                      <span className="text-[11px] text-[#627D98] block">
                        Affected People
                      </span>
                      <span className="text-sm font-bold font-mono text-[#06264B]">
                        {inc.affected_population.toLocaleString()}
                      </span>
                    </div>
                    <div className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-3">
                      <span className="text-[11px] text-[#627D98] block">
                        Node Target
                      </span>
                      <span className="text-sm font-bold font-mono text-[#1675D1]">
                        {inc.node_id}
                      </span>
                    </div>
                  </div>

                  {/* Step by step field checklist */}
                  <div className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-4 space-y-3">
                    <p className="text-xs font-semibold text-[#06264B] flex items-center gap-2">
                      <ClipboardText className="w-4 h-4 text-[#1675D1]" />
                      <span>Field Valve &amp; Isolation Checklist</span>
                    </p>
                    <div className="space-y-2">
                      {SAFETY_CHECKLIST.map((step, sIdx) => {
                        const checked = Boolean(checkedSteps[`${inc.id}:${sIdx}`]);
                        return (
                          <label
                            key={step}
                            htmlFor={`checklist-${inc.id}-${sIdx}`}
                            className="flex items-start gap-3 cursor-pointer text-xs text-[#334E68]"
                          >
                            <input
                              id={`checklist-${inc.id}-${sIdx}`}
                              name={`checklist-${inc.id}-${sIdx}`}
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleStep(inc.id, sIdx)}
                              className="mt-0.5 rounded border-[#B8D4EE] bg-white text-[#1675D1]"
                            />
                            <span className={checked ? "line-through text-[#627D98]" : ""}>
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
                      className="inline-flex items-center gap-1 rounded-lg bg-[#EAF4FC] border border-[#B8D4EE] px-3 py-2 text-xs font-semibold text-[#1675D1] hover:bg-[#DCEBFA]"
                    >
                      <MapPin className="w-4 h-4" />
                      <span>Site Route</span>
                      {coords && <ArrowSquareOut className="w-3.5 h-3.5" />}
                    </a>
                    <Link
                      href={`/incidents/${encodeURIComponent(inc.id)}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#F4F7FA] border border-[#DCE7F4] px-3 py-2 text-xs font-semibold text-[#06264B] hover:bg-[#EAF4FC]"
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
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-800 disabled:opacity-50"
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
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 disabled:opacity-50"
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
