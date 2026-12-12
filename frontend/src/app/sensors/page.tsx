"use client";

import React from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { OperationsPageLayout } from "@/components/layout/OperationsPageLayout";
import { LiveMonitoringPanel } from "@/components/monitoring/LiveMonitoringPanel";
import { SystemStatusPanel } from "@/components/system/SystemStatusPanel";

export default function SensorsPage() {
  return (
    <AuthGuard allowedRoles={["system_admin", "city_engineer", "ward_engineer", "field_crew"]}>
      <OperationsPageLayout
        title="Virtual Sensors & Offline Synchronization"
        subtitle="Simulated flow/pressure telemetry logs, sensor health diagnostics, SQLite WAL status, and IndexedDB outbox replay."
      >
        <LiveMonitoringPanel />
        <SystemStatusPanel />
      </OperationsPageLayout>
    </AuthGuard>
  );
}
