"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChartBar,
  CheckCircle,
  HardDrive,
  HardHat,
  MapPin,
  Pulse,
  Scales,
  ShieldCheck,
  SquaresFour,
  Warning,
  Wrench,
  X,
} from "@phosphor-icons/react";
import { SystemStatusBar } from "@/components/layout/SystemStatusBar";
import { useAuth } from "@/lib/auth-context";
import { useSync } from "@/lib/sync-manager";
import { formatShortTime } from "@/lib/formatters";
import type { RoleName } from "@/types/auth";

export type DashboardTab =
  | "all"
  | "map"
  | "monitoring"
  | "incidents"
  | "priorities"
  | "repairs"
  | "analytics"
  | "system"
  | "users";

interface NavItem {
  id: DashboardTab;
  label: string;
  icon: React.ComponentType<{ className?: string; weight?: "regular" | "duotone" | "fill" }>;
  roles?: RoleName[];
}

const NAV_ITEMS: NavItem[] = [
  { id: "all", label: "Command Overview", icon: SquaresFour },
  { id: "map", label: "Pipeline Map", icon: MapPin },
  { id: "monitoring", label: "Live Monitoring", icon: Pulse },
  { id: "incidents", label: "Incidents", icon: Warning },
  {
    id: "priorities",
    label: "Priority Analysis",
    icon: Scales,
    roles: ["system_admin", "city_engineer", "ward_engineer"],
  },
  { id: "repairs", label: "Repair Advisories", icon: Wrench },
  {
    id: "analytics",
    label: "Analytics",
    icon: ChartBar,
    roles: ["system_admin", "city_engineer", "ward_engineer"],
  },
  { id: "system", label: "System & Sync", icon: HardDrive },
  {
    id: "users",
    label: "User Management",
    icon: ShieldCheck,
    roles: ["system_admin"],
  },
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
  const { user } = useAuth();
  const { isUsingCachedData, cachedAt, errorMessage, bundle, totalPendingEvents } =
    useSync();

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || !user || item.roles.includes(user.role)
  );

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
    <nav aria-label="Dashboard sections" className="flex flex-col gap-2">
      {visibleItems.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelect(item.id)}
            className={`flex items-center justify-between rounded-xl px-3 py-2 text-left title-4 border motion-aqua-hover ${
              active
                ? "bg-[#172845] border-[#00D4FF] text-[#00D4FF]"
                : "bg-transparent border-transparent text-slate-300 hover:bg-[#13213A] hover:text-white"
            }`}
          >
            <span className="flex items-center gap-2">
              <Icon className="h-4 w-4 shrink-0" weight="duotone" />
              <span>{item.label}</span>
            </span>
            {item.id === "incidents" &&
              (bundle?.incidents.critical_count ?? 0) > 0 && (
                <span className="rounded-full bg-[#2B1622] border border-[#FF5A5F]/40 px-2 py-0.5 caption-5 font-mono text-[#FF5A5F]">
                  {bundle?.incidents.critical_count}
                </span>
              )}
            {item.id === "system" && totalPendingEvents > 0 && (
              <span className="rounded-full bg-[#2D2212] border border-[#F5A524]/40 px-2 py-0.5 caption-5 font-mono text-[#F5A524]">
                {totalPendingEvents}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-[#0B1220] text-white">
      <SystemStatusBar onOpenMobileMenu={() => setDrawerOpen(true)} />

      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard navigation"
        >
          <div
            className="fixed inset-0 bg-[#0B1220]/90 backdrop-blur-lg"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col gap-6 border-r border-[#1E90FF]/35 bg-[#0F1A2E] p-6">
            <div className="flex items-center justify-between">
              <span className="caption-3 font-mono tracking-widest text-[#00D4FF]">
                NAVIGATION
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1 text-slate-300 hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {navContent}
          </aside>
        </div>
      )}

      <div className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[248px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-20 flex flex-col gap-4 rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 p-4">
            <div>
              <p className="caption-3 font-mono uppercase tracking-wider text-slate-400">
                Operations Modules
              </p>
              <p className="caption-5 text-slate-400 mt-1">
                Simulated digital twin topology
              </p>
            </div>

            {navContent}

            <div className="space-y-2 rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-3">
              <p className="caption-3 text-white">Dedicated Views</p>
              <div className="flex flex-col gap-1 caption-4 text-[#00D4FF]">
                <Link href="/live-map" className="hover:underline">Live Leak Map</Link>
                <Link href="/repairs" className="hover:underline">Repair Priority Queue</Link>
                <Link href="/field" className="hover:underline inline-flex items-center gap-1">
                  <HardHat className="w-3.5 h-3.5" />
                  <span>Field Engineer Console</span>
                </Link>
                <Link href="/" className="text-slate-300 hover:text-white">
                  Back to Landing Page
                </Link>
              </div>
            </div>

            <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-3">
              <p className="caption-3 text-[#22C55E] flex items-center gap-2">
                <CheckCircle className="h-4 w-4 shrink-0" weight="fill" />
                <span>Advisory Only Policy</span>
              </p>
              <p className="caption-5 text-slate-400 mt-1">
                Repair suggestions guide human engineers before dispatch sign off.
              </p>
            </div>
          </div>
        </aside>

        <main id="main-content" className="min-w-0 space-y-6">
          {isUsingCachedData && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#F5A524]/45 bg-[#2D2212] px-4 py-3 caption-2 text-amber-200"
            >
              <span>
                Offline Resilience Mode: Viewing cached IndexedDB telemetry{" "}
                {cachedAt ? (
                  <>
                    from <strong>{formatShortTime(cachedAt)}</strong>
                  </>
                ) : (
                  "(local buffer active)"
                )}
                .
              </span>
              <span className="font-mono caption-4">
                Queued: {totalPendingEvents}
              </span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-2xl border border-[#FF5A5F]/45 bg-[#2B1622] px-4 py-3 caption-2 text-rose-200"
            >
              Backend connection notice: {errorMessage}
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
}
