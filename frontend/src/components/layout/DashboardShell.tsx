"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  ChartBar,
  CheckCircle,
  DropHalfBottom,
  GearSix,
  HardHat,
  MapPin,
  Pulse,
  Scales,
  SquaresFour,
  UserCircle,
  Wrench,
  X,
} from "@phosphor-icons/react";
import { SystemStatusBar } from "@/components/layout/SystemStatusBar";
import { AquaSentinelLogo } from "@/components/ui/AquaSentinelLogo";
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

interface SidebarNavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; weight?: "regular" | "duotone" | "fill" }>;
  roles?: RoleName[];
}

const SIDEBAR_ITEMS: SidebarNavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: SquaresFour },
  { href: "/live-map", label: "Live Pipeline Map", icon: MapPin },
  { href: "/leak-detection", label: "Leak Detection", icon: DropHalfBottom },
  {
    href: "/impact",
    label: "Equity Prioritization",
    icon: Scales,
    roles: ["system_admin", "city_engineer", "ward_engineer"],
  },
  { href: "/repairs", label: "Repair Management", icon: Wrench },
  { href: "/sensors", label: "Sensor Monitoring", icon: Pulse },
  {
    href: "/analytics",
    label: "Analytics & Reports",
    icon: ChartBar,
    roles: ["system_admin", "city_engineer", "ward_engineer"],
  },
  { href: "/settings", label: "Settings", icon: GearSix },
  { href: "/profile", label: "User Profile", icon: UserCircle },
];

interface DashboardShellProps {
  activeTab?: DashboardTab;
  onSelectTab?: (tab: DashboardTab) => void;
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { user } = useAuth();
  const { isUsingCachedData, cachedAt, errorMessage, bundle, totalPendingEvents } =
    useSync();

  const visibleItems = SIDEBAR_ITEMS.filter(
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

  const navContent = (
    <nav aria-label="Dashboard sidebar navigation" className="flex flex-col gap-1.5">
      {visibleItems.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.href ||
          (item.href === "/leak-detection" && pathname.startsWith("/incidents/"));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setDrawerOpen(false)}
            aria-current={active ? "page" : undefined}
            className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? "bg-[#1675D1] text-white shadow-[0_4px_14px_rgba(22,117,209,0.35)]"
                : "text-slate-200 hover:bg-white/10 hover:text-white"
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Icon
                className={`h-4 w-4 shrink-0 ${active ? "text-white" : "text-[#56B8F5]"}`}
                weight="duotone"
              />
              <span className="truncate">{item.label}</span>
            </span>

            {item.href === "/leak-detection" &&
              (bundle?.incidents.critical_count ?? 0) > 0 && (
                <span className="rounded-full bg-red-500/20 border border-red-400/50 px-2 py-0.5 text-[11px] font-mono text-red-200">
                  {bundle?.incidents.critical_count}
                </span>
              )}
            {item.href === "/settings" && totalPendingEvents > 0 && (
              <span className="rounded-full bg-amber-500/20 border border-amber-400/50 px-2 py-0.5 text-[11px] font-mono text-amber-200">
                {totalPendingEvents}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-[#F4F7FA] text-[#06264B]">
      <SystemStatusBar onOpenMobileMenu={() => setDrawerOpen(true)} />

      {/* Mobile / Tablet Slide-Over Navy Sidebar */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard navigation"
        >
          <div
            className="fixed inset-0 bg-[#031A35]/70 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col justify-between gap-6 border-r border-white/10 bg-[#031A35] text-white p-5 overflow-y-auto">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <AquaSentinelLogo variant="icon" size="sm" />
                  <span className="text-xs font-mono uppercase tracking-widest text-[#56B8F5]">
                    Operations Menu
                  </span>
                </div>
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
            </div>

            <div className="space-y-3 border-t border-white/10 pt-4">
              <Link
                href="/field"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-2 rounded-xl bg-[#06264B] border border-white/15 px-3 py-2 text-xs font-medium text-[#56B8F5]"
              >
                <HardHat className="w-4 h-4" />
                <span>Field Crew Console</span>
              </Link>
              <Link
                href="/"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-300 hover:text-white"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Public Website</span>
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* Main Responsive Workspace Grid */}
      <div className="mx-auto grid w-full max-w-[1640px] flex-1 grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Desktop Persistent Deep Navy Sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-20 flex flex-col gap-5 rounded-2xl bg-[#06264B] text-white border border-[#031A35] p-4 shadow-[0_14px_36px_rgba(3,26,53,0.16)]">
            <div className="px-1 pb-3 border-b border-white/10 flex items-center gap-2.5">
              <AquaSentinelLogo variant="icon" size="sm" />
              <div className="min-w-0">
                <p className="text-[11px] font-mono uppercase tracking-wider text-[#56B8F5]">
                  Operations Navigation
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5 truncate">
                  DEMO / SIMULATED · Bengaluru Twin
                </p>
              </div>
            </div>

            {navContent}

            <div className="space-y-2 rounded-xl bg-[#031A35] border border-white/10 p-3">
              <p className="text-xs font-semibold text-white">Field Operations</p>
              <Link
                href="/field"
                className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                  pathname === "/field"
                    ? "bg-[#1675D1] text-white"
                    : "text-[#56B8F5] hover:bg-white/10"
                }`}
              >
                <HardHat className="w-3.5 h-3.5" />
                <span>Field Crew Console</span>
              </Link>
              <Link
                href="/"
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Public Website</span>
              </Link>
            </div>

            <div className="rounded-xl bg-[#031A35] border border-white/10 p-3">
              <p className="text-xs font-medium text-emerald-400 flex items-center gap-2">
                <CheckCircle className="h-4 w-4 shrink-0" weight="fill" />
                <span>Advisory Only Policy</span>
              </p>
              <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                Repair recommendations support municipal engineers prior to dispatch sign-off.
              </p>
            </div>
          </div>
        </aside>

        {/* Clean White/Light-Blue Main Content Area */}
        <main id="main-content" className="min-w-0 space-y-6">
          {isUsingCachedData && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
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
              <span className="font-mono font-semibold">Queued: {totalPendingEvents}</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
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
