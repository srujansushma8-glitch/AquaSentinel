"use client";

import React from "react";
import {
  CloudOff,
  Database,
  RefreshCw,
  Wifi,
  WifiOff,
  Menu,
  Droplets,
} from "lucide-react";
import { useSync } from "@/lib/sync-manager";
import { formatShortTime } from "@/lib/formatters";

interface SystemStatusBarProps {
  onOpenMobileMenu: () => void;
}

export function SystemStatusBar({ onOpenMobileMenu }: SystemStatusBarProps) {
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
        </div>
      </div>
    </header>
  );
}
