"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  HardDrive,
  LayoutDashboard,
  Map as MapIcon,
  Scale,
  Wrench,
  X,
} from "lucide-react";
import { SystemStatusBar } from "@/components/layout/SystemStatusBar";
import { useSync } from "@/lib/sync-manager";
import { formatShortTime } from "@/lib/formatters";

export type DashboardTab =
  | "all"
  | "map"
  | "monitoring"
  | "incidents"
  | "priorities"
  | "repairs"
  | "analytics"
  | "system";

interface NavItem {
  id: DashboardTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: "all", label: "Command Overview", icon: LayoutDashboard },
  { id: "map", label: "Pipeline Map", icon: MapIcon },
  { id: "monitoring", label: "Live Monitoring", icon: Activity },
  { id: "incidents", label: "Incidents", icon: AlertTriangle },
  { id: "priorities", label: "Priority Analysis", icon: Scale },
  { id: "repairs", label: "Repair Advisories", icon: Wrench },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "system", label: "System & Sync", icon: HardDrive },
];

interface DashboardShellProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  children: React.ReactNode;
}

export function DashboardShell({
  activeTab,
  onSelectTab,
  children,
}: DashboardShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { isUsingCachedData, cachedAt, errorMessage, bundle, totalPendingEvents } = useSync();

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const handleSelect = (tab: DashboardTab) => {
    onSelectTab(tab);
    setDrawerOpen(false);
  };

  const navContent = (
    <nav aria-label="Dashboard sections" className="flex flex-col gap-1.5">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelect(item.id)}
            className="flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors"
            style={{
              backgroundColor: active ? "var(--accent-blue-soft)" : "transparent",
              color: active ? "var(--accent-cyan)" : "var(--text-secondary)",
              border: active
                ? "1px solid var(--border-strong)"
                : "1px solid transparent",
            }}
          >
            <span className="flex items-center gap-2.5">
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </span>
            {item.id === "incidents" && (bundle?.incidents.critical_count ?? 0) > 0 && (
              <span
                className="rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums"
                style={{
                  backgroundColor: "var(--status-critical-soft)",
                  color: "var(--status-critical)",
                }}
              >
                {bundle?.incidents.critical_count}
              </span>
            )}
            {item.id === "system" && totalPendingEvents > 0 && (
              <span
                className="rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums"
                style={{
                  backgroundColor: "var(--status-warning-soft)",
                  color: "var(--status-warning)",
                }}
              >
                {totalPendingEvents}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-dvh flex-col" style={{ backgroundColor: "var(--bg-canvas)" }}>
      <SystemStatusBar onOpenMobileMenu={() => setDrawerOpen(true)} />

      {/* Mobile Navigation Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard navigation"
        >
          <div
            className="fixed inset-0 bg-slate-950/75"
            onClick={() => setDrawerOpen(false)}
          />
          <aside
            className="relative z-10 flex w-72 max-w-[85vw] flex-col gap-5 border-r p-5"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              boxShadow: "var(--shadow-drawer)",
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold tracking-wide text-sky-300">
                NAVIGATION
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5"
                style={{ color: "var(--text-secondary)" }}
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {navContent}
          </aside>
        </div>
      )}

      <div className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 gap-6 px-4 py-5 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block">
          <div className="aqua-card sticky top-20 flex flex-col gap-5 p-4">
            <div>
              <p
                className="mb-3 px-2 text-[11px] font-semibold uppercase tracking-widest"
                style={{ color: "var(--text-muted)" }}
              >
                Operations Views
              </p>
              {navContent}
            </div>

            <div
              className="rounded-lg border p-3 text-xs"
              style={{
                backgroundColor: "var(--bg-inset)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-sky-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Srujan Integration</span>
              </div>
              <p style={{ color: "var(--text-muted)" }}>
                Priorities &amp; equity weights load verbatim from backend contract{" "}
                <code className="text-sky-400">
                  {bundle?.priorities.scoring_model ?? "srujan-equity-v1"}
                </code>
                .
              </p>
            </div>
          </div>
        </aside>

        {/* Main Intelligence Workspace */}
        <main className="min-w-0 space-y-6">
          {(isUsingCachedData || errorMessage || bundle?.health.data_source === "mock_adapter") && (
            <div className="flex flex-col gap-2">
              {isUsingCachedData && (
                <div
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-xs"
                  style={{
                    backgroundColor: "var(--status-warning-soft)",
                    borderColor: "rgba(245, 158, 11, 0.35)",
                    color: "#fde68a",
                  }}
                >
                  <span>
                    <strong>Offline Cache Active:</strong> Displaying latest IndexedDB snapshot
                    {cachedAt ? ` saved at ${formatShortTime(cachedAt)}` : ""}. Pending events:{" "}
                    <strong>{totalPendingEvents}</strong>.
                  </span>
                </div>
              )}

              {errorMessage && (
                <div
                  className="rounded-lg border px-4 py-2.5 text-xs"
                  style={{
                    backgroundColor: "rgba(239, 68, 68, 0.12)",
                    borderColor: "var(--border-critical)",
                    color: "#fecaca",
                  }}
                >
                  {errorMessage}
                </div>
              )}
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
}
