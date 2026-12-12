"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  CloudOff,
  Database,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Wifi,
  WifiOff,
  Menu,
  Droplets,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useSync } from "@/lib/sync-manager";
import { formatShortTime } from "@/lib/formatters";

interface SystemStatusBarProps {
  onOpenMobileMenu: () => void;
}

export function SystemStatusBar({ onOpenMobileMenu }: SystemStatusBarProps) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const {
    bundle,
    connectivityState,
    isUsingCachedData,
    lastSyncAt,
    totalPendingEvents,
    syncing,
    syncNow,
    toggleSimulatedOffline,
  } = useSync();

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const isOnline = connectivityState === "online";
  const dataSource = bundle?.health.data_source ?? "connecting";

  return (
    <header
      className="sticky top-0 z-30 border-b px-4 py-3 sm:px-6"
      style={{
        backgroundColor: "var(--bg-canvas-elevated)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border lg:hidden"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-lg border"
              style={{
                backgroundColor: "var(--accent-cyan-soft)",
                borderColor: "var(--border-strong)",
                color: "var(--accent-cyan)",
              }}
            >
              <Droplets className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-semibold tracking-tight sm:text-lg">
                  AquaSentinel
                </h1>
                <span
                  className="hidden rounded-full px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider sm:inline-flex"
                  style={{
                    backgroundColor:
                      dataSource === "mock_adapter"
                        ? "var(--accent-blue-soft)"
                        : "var(--status-normal-soft)",
                    color:
                      dataSource === "mock_adapter"
                        ? "var(--accent-sky)"
                        : "var(--status-normal)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  {dataSource === "mock_adapter" ? "Mock Simulation Adapter" : dataSource}
                </span>
              </div>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Municipal Water Infrastructure Intelligence
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Connectivity Indicator */}
          <div
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium"
            style={{
              backgroundColor: isOnline
                ? "var(--status-normal-soft)"
                : "var(--status-warning-soft)",
              borderColor: isOnline
                ? "rgba(16, 185, 129, 0.35)"
                : "rgba(245, 158, 11, 0.4)",
              color: isOnline ? "var(--status-normal)" : "var(--status-warning)",
            }}
          >
            {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            <span>
              {connectivityState === "online"
                ? "Online"
                : connectivityState === "simulated_offline"
                  ? "Simulated Offline"
                  : connectivityState === "browser_offline"
                    ? "Browser Offline"
                    : "Backend Offline"}
            </span>
          </div>

          {/* Pending Events Badge */}
          <div
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs tabular-nums"
            style={{
              backgroundColor:
                totalPendingEvents > 0
                  ? "var(--status-warning-soft)"
                  : "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color:
                totalPendingEvents > 0
                  ? "var(--status-warning)"
                  : "var(--text-secondary)",
            }}
            title="Queued events awaiting synchronization"
          >
            <Database className="h-3.5 w-3.5" />
            <span>Pending: {totalPendingEvents}</span>
          </div>

          {/* Last Sync */}
          <span
            className="hidden text-xs tabular-nums md:inline"
            style={{ color: "var(--text-muted)" }}
          >
            Last sync: {formatShortTime(lastSyncAt)}
            {isUsingCachedData ? " (Cached)" : ""}
          </span>

          {/* Demo Offline Toggle */}
          <button
            type="button"
            onClick={() => void toggleSimulatedOffline()}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors hover:brightness-110"
            style={{
              backgroundColor:
                connectivityState === "simulated_offline"
                  ? "var(--status-warning-soft)"
                  : "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              color:
                connectivityState === "simulated_offline"
                  ? "var(--status-warning)"
                  : "var(--text-primary)",
            }}
          >
            <CloudOff className="h-3.5 w-3.5" />
            <span>
              {connectivityState === "simulated_offline" ? "Restore Online" : "Simulate Offline"}
            </span>
          </button>

          {/* Manual Sync Trigger */}
          <button
            type="button"
            onClick={() => void syncNow()}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-opacity disabled:opacity-60"
            style={{
              backgroundColor: "var(--accent-blue)",
              color: "#ffffff",
            }}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            <span>{syncing ? "Syncing..." : "Sync Now"}</span>
          </button>

          {/* Authenticated Role Badge & Logout */}
          {user && (
            <div className="flex items-center gap-2 border-l border-sky-400/20 pl-2 sm:pl-3">
              <div className="hidden items-center gap-1.5 rounded-full border border-[#1E90FF]/35 bg-[#0F1D34] px-2.5 py-1 text-xs xl:inline-flex">
                <ShieldCheck className="h-3.5 w-3.5 text-[#00D4FF]" />
                <span className="font-semibold text-white">{user.full_name}</span>
                <span className="text-slate-400">·</span>
                <span className="text-sky-300">{user.role_label}</span>
                {(user.assigned_ward_id || user.assigned_team_id) && (
                  <span className="ml-1 rounded bg-[#1E90FF]/20 px-1.5 py-0.5 font-mono text-[10px] text-[#00D4FF]">
                    {user.assigned_ward_id ?? user.assigned_team_id}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/35 bg-[#FF5A5F]/10 px-2.5 py-1.5 text-xs font-semibold text-rose-200 transition-colors hover:bg-[#FF5A5F]/20"
                title={`Sign out (${user.employee_id})`}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
