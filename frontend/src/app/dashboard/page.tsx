"use client";

import React, { useState } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { UserManagementPanel } from "@/components/admin/UserManagementPanel";
import { DashboardShell, type DashboardTab } from "@/components/layout/DashboardShell";
import { OverviewCards } from "@/components/overview/OverviewCards";
import { LiveMonitoringPanel } from "@/components/monitoring/LiveMonitoringPanel";
import { PipelineMap } from "@/components/map/PipelineMap";
import { IncidentTable } from "@/components/incidents/IncidentTable";
import { IncidentDetailModal } from "@/components/incidents/IncidentDetailModal";
import { PriorityAnalysisPanel } from "@/components/priorities/PriorityAnalysisPanel";
import { RecommendationsPanel } from "@/components/recommendations/RecommendationsPanel";
import { AnalyticsCharts } from "@/components/analytics/AnalyticsCharts";
import { SystemStatusPanel } from "@/components/system/SystemStatusPanel";
import { useAuth } from "@/lib/auth-context";
import { useSync } from "@/lib/sync-manager";

function DashboardContent() {
  const [activeTab, setActiveTab] = useState<DashboardTab>("all");
  const [inspectedIncidentId, setInspectedIncidentId] = useState<string | null>(null);
  const { user, hasPermission } = useAuth();
  const { loading, bundle } = useSync();

  const showAll = activeTab === "all";
  const canViewPriorities =
    hasPermission("impact:read_all") || hasPermission("impact:read_assigned_ward");
  const canViewAnalytics =
    hasPermission("impact:read_all") || hasPermission("impact:read_assigned_ward");
  const isSystemAdmin = user?.role === "system_admin";

  return (
    <DashboardShell activeTab={activeTab} onSelectTab={setActiveTab}>
      {loading && !bundle ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="aqua-card h-32 animate-pulse p-4"
                aria-label="Loading overview metrics"
              />
            ))}
          </div>
          <div className="aqua-card h-96 animate-pulse p-4" />
        </div>
      ) : (
        <div className="space-y-6">
          {(showAll || activeTab === "monitoring") && <OverviewCards />}

          {(showAll || activeTab === "map") && (
            <PipelineMap onInspectIncident={(id) => setInspectedIncidentId(id)} />
          )}

          {(showAll || activeTab === "monitoring") && <LiveMonitoringPanel />}

          {(showAll || activeTab === "incidents") && (
            <IncidentTable onInspectIncident={(id) => setInspectedIncidentId(id)} />
          )}

          {canViewPriorities && (showAll || activeTab === "priorities") && (
            <PriorityAnalysisPanel />
          )}

          {(showAll || activeTab === "repairs") && <RecommendationsPanel />}

          {canViewAnalytics && (showAll || activeTab === "analytics") && (
            <AnalyticsCharts />
          )}

          {(showAll || activeTab === "system") && <SystemStatusPanel />}

          {isSystemAdmin && (showAll || activeTab === "users") && (
            <UserManagementPanel />
          )}
        </div>
      )}

      <IncidentDetailModal
        incidentId={inspectedIncidentId}
        onClose={() => setInspectedIncidentId(null)}
      />
    </DashboardShell>
  );
}

export default function AquaSentinelDashboardPage() {
  return (
    <AuthGuard allowedRoles={["system_admin", "city_engineer", "ward_engineer", "field_crew"]}>
      <DashboardContent />
    </AuthGuard>
  );
}
