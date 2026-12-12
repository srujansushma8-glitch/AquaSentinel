"use client";

import React from "react";
import {
  CheckCircle2,
  CloudOff,
  Database,
  PlusCircle,
  RefreshCw,
  Server,
} from "lucide-react";
import { useSync } from "@/lib/sync-manager";
import { formatShortTime, formatUtcDateTime, getStatusStyle } from "@/lib/formatters";

export function SystemStatusPanel() {
  const {
    bundle,
    connectivityState,
    lastSyncAt,
    browserQueue,
    totalPendingEvents,
    lastSyncResult,
    syncing,
    syncNow,
    toggleSimulatedOffline,
    queueDemoReadingBurst,
  } = useSync();

  const health = bundle?.health;
  const diag = bundle?.syncDiagnostics;

  return (
    <section aria-labelledby="system-heading" className="aqua-card aqua-section-isolated p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="system-heading" className="text-base font-semibold tracking-tight text-[#06264B]">
            System Status &amp; Offline-First Synchronization
          </h2>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            API health, SQLite WAL persistence, IndexedDB client buffer, and idempotent sync audit
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void queueDemoReadingBurst()}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors hover:brightness-110"
            style={{
              backgroundColor: "var(--bg-inset)",
              borderColor: "var(--border-strong)",
              color: "var(--accent-cyan)",
            }}
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Queue Sample Reading</span>
          </button>

          <button
            type="button"
            onClick={() => void toggleSimulatedOffline()}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium"
            style={{
              backgroundColor:
                connectivityState === "simulated_offline"
                  ? "var(--status-warning-soft)"
                  : "var(--bg-inset)",
              borderColor: "var(--border-subtle)",
              color:
                connectivityState === "simulated_offline"
                  ? "var(--status-warning)"
                  : "var(--text-primary)",
            }}
          >
            <CloudOff className="h-3.5 w-3.5" />
            <span>
              {connectivityState === "simulated_offline"
                ? "Exit Offline Simulation"
                : "Simulate Outage"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void syncNow()}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-60"
            style={{
              backgroundColor: "var(--accent-blue)",
              color: "#ffffff",
            }}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            <span>{syncing ? "Reconciling..." : "Trigger POST /api/sync"}</span>
          </button>
        </div>
      </div>

      {/* Diagnostic Cards */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div
          className="rounded-xl border p-3.5"
          style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}
        >
          <span className="flex items-center gap-1.5 text-xs" style={{ color: "var(--text-muted)" }}>
            <Server className="h-3.5 w-3.5 text-[#1675D1]" />
            API Health
          </span>
          <p className="mt-1.5 text-lg font-semibold uppercase text-[#06264B]">
            {health?.status ?? "Offline"}
          </p>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Source: {health?.data_source ?? "IndexedDB fallback"}
          </p>
        </div>

        <div
          className="rounded-xl border p-3.5"
          style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}
        >
          <span className="flex items-center gap-1.5 text-xs" style={{ color: "var(--text-muted)" }}>
            <Database className="h-3.5 w-3.5 text-[#1675D1]" />
            SQLite Persistence
          </span>
          <p className="mt-1.5 text-lg font-semibold uppercase text-[#06264B]">
            {health?.database.status ?? "Cached"} ({health?.database.journal_mode ?? "wal"})
          </p>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Backend outbox pending: {health?.pending_events ?? 0}
          </p>
        </div>

        <div
          className="rounded-xl border p-3.5"
          style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}
        >
          <span className="flex items-center gap-1.5 text-xs" style={{ color: "var(--text-muted)" }}>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            Last Synchronization
          </span>
          <p className="mt-1.5 text-lg font-semibold tabular-nums text-[#06264B]">
            {formatShortTime(lastSyncAt ?? health?.last_sync_at)}
          </p>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            {lastSyncResult
              ? `Batch ${lastSyncResult.batch_id}: +${lastSyncResult.accepted_count} / dedup ${lastSyncResult.deduplicated_count}`
              : "Auto-sync active on reconnect"}
          </p>
        </div>

        <div
          className="rounded-xl border p-3.5"
          style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}
        >
          <span className="text-xs" style={{ color: "var(--text-muted)" }}>
            Pending Events (Browser + Server)
          </span>
          <p className="mt-1.5 text-lg font-semibold tabular-nums">
            {totalPendingEvents}
          </p>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Browser IndexedDB: {browserQueue.length} · Server Outbox:{" "}
            {health?.pending_events ?? 0}
          </p>
        </div>
      </div>

      {/* Queues & Recent Sync Batches */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div
          className="rounded-xl border p-4"
          style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}
        >
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#06264B]">
            Pending Offline Queue (IndexedDB &amp; Outbox)
          </h3>
          {browserQueue.length === 0 && (diag?.pending_outbox.length ?? 0) === 0 ? (
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              All queued telemetry and operator events have been synchronized cleanly.
            </p>
          ) : (
            <ul className="aqua-scroll max-h-44 space-y-2 text-xs">
              {browserQueue.map((item) => (
                <li
                  key={item.event_id}
                  className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.label}</p>
                    <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      Client queue · {formatShortTime(item.observed_at)}
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-800">
                    Pending Client
                  </span>
                </li>
              ))}
              {diag?.pending_outbox.map((item) => (
                <li
                  key={item.event_id}
                  className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#06264B]">
                      {item.event_type} ({item.event_id})
                    </p>
                    <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      SQLite outbox · {formatShortTime(item.created_at)}
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-800">
                    {item.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div
          className="rounded-xl border p-4"
          style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}
        >
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#06264B]">
            Recent Sync Reconciliation Batches
          </h3>
          {diag && diag.recent_batches.length > 0 ? (
            <ul className="aqua-scroll max-h-44 space-y-2 text-xs">
              {diag.recent_batches.slice(0, 6).map((b) => (
                <li
                  key={b.batch_id}
                  className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium tabular-nums">
                      {b.batch_id} · +{b.accepted_count} accepted, {b.deduplicated_count} dedup
                      {b.rejected_count > 0 ? `, ${b.rejected_count} rejected` : ""}
                    </p>
                    <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {b.client_id} · {formatUtcDateTime(b.completed_at)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${getStatusStyle(
                      b.status
                    )}`}
                  >
                    {b.status}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              No sync batches recorded yet. Click &ldquo;Queue Sample Reading&rdquo; or &ldquo;Trigger POST /api/sync&rdquo; to verify.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
