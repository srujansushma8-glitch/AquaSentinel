"use client";

import React, { useState } from "react";
import { DashboardShell, type DashboardTab } from "@/components/layout/DashboardShell";
import { OverviewCards } from "@/components/overview/OverviewCards";
import { LiveMonitoringPanel } from "@/components/monitoring/LiveMonitoringPanel";
import { SystemStatusPanel } from "@/components/system/SystemStatusPanel";
import { useSync } from "@/lib/sync-manager";

export default function AquaSentinelDashboardPage() {
  const [activeTab, setActiveTab] = useState<DashboardTab>("all");
  const { loading, bundle } = useSync();

  return (
    <DashboardShell activeTab={activeTab} onSelectTab={setActiveTab}>
      {loading && !bundle ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="aqua-card h-32 animate-pulse p-4"
              aria-label="Loading overview metrics"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {(activeTab === "all" || activeTab === "monitoring") && <OverviewCards />}

          {(activeTab === "all" || activeTab === "monitoring") && <LiveMonitoringPanel />}

          {(activeTab === "all" || activeTab === "system") && <SystemStatusPanel />}
        </div>
      )}
    </DashboardShell>
  );
}
