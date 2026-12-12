"use client";

import React from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { OperationsPageLayout } from "@/components/layout/OperationsPageLayout";
import { SystemStatusPanel } from "@/components/system/SystemStatusPanel";
import { UserManagementPanel } from "@/components/admin/UserManagementPanel";
import { useAuth } from "@/lib/auth-context";
import { useSync } from "@/lib/sync-manager";

function SettingsContent() {
  const { user } = useAuth();
  const { analyticsWindow, setAnalyticsWindow } = useSync();

  return (
    <OperationsPageLayout
      title="Platform Settings, Offline Sync & Governance"
      subtitle="Configure telemetry display preferences, inspect SQLite WAL and IndexedDB outbox diagnostics, and manage RBAC staff accounts (Admin)."
    >
      <section className="rounded-2xl bg-white border border-[#DCE7F4] p-5 flex flex-wrap items-center justify-between gap-4 shadow-[0_8px_24px_rgba(6,38,75,0.06)]">
        <div>
          <h2 className="text-sm font-semibold text-[#06264B]">
            Default Analytics Window
          </h2>
          <p className="text-xs text-[#627D98]">
            Select the default time horizon used across Dashboard trends and Analytics reports.
          </p>
        </div>
        <div
          className="inline-flex rounded-xl border border-[#DCE7F4] bg-[#F4F7FA] p-1"
          role="group"
          aria-label="Default analytics window"
        >
          {(["6h", "24h", "7d"] as const).map((win) => (
            <button
              key={win}
              type="button"
              onClick={() => setAnalyticsWindow(win)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold uppercase transition-colors ${
                analyticsWindow === win
                  ? "bg-[#1675D1] text-white"
                  : "text-[#334E68] hover:text-[#06264B]"
              }`}
            >
              {win}
            </button>
          ))}
        </div>
      </section>

      <SystemStatusPanel />

      {user?.role === "system_admin" && <UserManagementPanel />}
    </OperationsPageLayout>
  );
}

export default function SettingsPage() {
  return (
    <AuthGuard allowedRoles={["system_admin", "city_engineer", "ward_engineer", "field_crew"]}>
      <SettingsContent />
    </AuthGuard>
  );
}
