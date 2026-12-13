"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import {
  enqueueOfflineEvent,
  listQueuedOfflineEvents,
  loadSnapshot,
  removeQueuedEvents,
  saveSnapshot,
  type QueuedSyncEvent,
} from "@/lib/offline-db";
import type {
  AnalyticsResponse,
  HealthResponse,
  IncidentsListResponse,
  PrioritiesResponse,
  ReadingsResponse,
  RecommendationsResponse,
  SensorsResponse,
  SyncDiagnosticsResponse,
  SyncEventIn,
  SyncResponse,
  WardsResponse,
} from "@/types/api";

export interface DashboardBundle {
  health: HealthResponse;
  wards: WardsResponse;
  sensors: SensorsResponse;
  readings: ReadingsResponse;
  incidents: IncidentsListResponse;
  priorities: PrioritiesResponse;
  recommendations: RecommendationsResponse;
  analytics: AnalyticsResponse;
  syncDiagnostics: SyncDiagnosticsResponse;
}

export type ConnectivityState =
  | "online"
  | "simulated_offline"
  | "backend_unreachable"
  | "browser_offline";

interface SyncContextValue {
  bundle: DashboardBundle | null;
  analyticsWindow: "6h" | "24h" | "7d";
  setAnalyticsWindow: (win: "6h" | "24h" | "7d") => void;
  connectivityState: ConnectivityState;
  isOfflineActive: boolean;
  isUsingCachedData: boolean;
  cachedAt: string | null;
  lastSyncAt: string | null;
  browserQueue: QueuedSyncEvent[];
  totalPendingEvents: number;
  lastSyncResult: SyncResponse | null;
  loading: boolean;
  syncing: boolean;
  errorMessage: string | null;
  refreshAll: () => Promise<void>;
  syncNow: () => Promise<SyncResponse | null>;
  toggleSimulatedOffline: () => Promise<void>;
  dispatchSyncEvent: (event: SyncEventIn, label: string) => Promise<void>;
  acknowledgeIncident: (incidentId: string, status: string, notes: string) => Promise<void>;
  queueDemoReadingBurst: () => Promise<void>;
}

const SyncContext = createContext<SyncContextValue | null>(null);

const CLIENT_ID = "aquasentinel-dashboard-web";
const SNAPSHOT_KEY = "dashboard_bundle_v1";

function toSyncPayload(queued: QueuedSyncEvent[]): SyncEventIn[] {
  return queued.map((item) => ({
    event_id: item.event_id,
    idempotency_key: item.idempotency_key,
    event_type: item.event_type,
    observed_at: item.observed_at,
    sequence_no: item.sequence_no,
    payload: item.payload,
  }));
}

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user, loading: authLoading } = useAuth();
  const snapshotKey = user ? `${SNAPSHOT_KEY}_${user.id}` : SNAPSHOT_KEY;
  const [bundle, setBundle] = useState<DashboardBundle | null>(null);
  const [analyticsWindow, setAnalyticsWindowState] = useState<"6h" | "24h" | "7d">("24h");
  const [browserOnline, setBrowserOnline] = useState<boolean>(true);
  const [backendReachable, setBackendReachable] = useState<boolean>(true);
  const [demoOfflineOverride, setDemoOfflineOverride] = useState<boolean>(false);
  const [isUsingCachedData, setIsUsingCachedData] = useState<boolean>(false);
  const [cachedAt, setCachedAt] = useState<string | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);
  const [browserQueue, setBrowserQueue] = useState<QueuedSyncEvent[]>([]);
  const [lastSyncResult, setLastSyncResult] = useState<SyncResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const cursorRef = useRef<string | null>(null);
  const sequenceRef = useRef<number>(900);

  const reloadBrowserQueue = useCallback(async () => {
    const queued = await listQueuedOfflineEvents();
    setBrowserQueue(queued);
    return queued;
  }, []);

  const fetchLiveBundle = useCallback(
    async (win: "6h" | "24h" | "7d"): Promise<DashboardBundle> => {
      const canSeeImpact = user?.role !== "field_crew";
      const [
        health,
        wards,
        sensors,
        readings,
        incidents,
        priorities,
        recommendations,
        analyticsOrNull,
        syncDiagnostics,
      ] = await Promise.all([
        apiClient.getHealth(),
        apiClient.getWards(),
        apiClient.getSensors(),
        apiClient.getReadings({ limit: 120 }),
        apiClient.getIncidents(),
        canSeeImpact
          ? apiClient.getPriorities()
          : Promise.resolve({
              data_source: "rbac_scoped",
              scoring_model: "restricted",
              count: 0,
              priorities: [],
            }),
        apiClient.getRecommendations(),
        canSeeImpact ? apiClient.getAnalytics(win) : Promise.resolve(null),
        apiClient.getSyncDiagnostics(),
      ]);

      const crewLossLph = incidents.total_estimated_loss_lph;
      const crewTopWard =
        incidents.incidents[0]?.ward_name ?? user?.assigned_ward_id ?? "Assigned Ward";
      const analytics: AnalyticsResponse = analyticsOrNull ?? {
        data_source: "rbac_scoped",
        window: win,
        generated_at: new Date().toISOString(),
        flow_pressure_series: [],
        incident_trends: [],
        benchmarks: [],
        water_loss_metrics: {
          total_estimated_loss_lph: crewLossLph,
          projected_daily_loss_liters: Math.round(crewLossLph * 24),
          top_loss_ward: crewTopWard,
          critical_share_pct:
            incidents.count > 0
              ? Math.round((incidents.critical_count / incidents.count) * 1000) / 10
              : 0,
          potential_savings_lph: Math.round(crewLossLph * 0.85),
        },
      };

      return {
        health,
        wards,
        sensors,
        readings,
        incidents,
        priorities,
        recommendations,
        analytics,
        syncDiagnostics,
      };
    },
    [user?.assigned_ward_id, user?.role]
  );

  const refreshAll = useCallback(
    async (overrideWindow?: "6h" | "24h" | "7d") => {
      if (!isAuthenticated) {
        setBundle(null);
        setLoading(false);
        return;
      }
      const targetWindow = overrideWindow ?? analyticsWindow;

      if (demoOfflineOverride || (typeof navigator !== "undefined" && !navigator.onLine)) {
        const cached = await loadSnapshot<DashboardBundle>(snapshotKey);
        if (cached) {
          setBundle(cached.data);
          setCachedAt(cached.cachedAt);
          setIsUsingCachedData(true);
        }
        await reloadBrowserQueue();
        setLoading(false);
        return;
      }

      try {
        const live = await fetchLiveBundle(targetWindow);
        setBundle(live);
        setBackendReachable(true);
        setIsUsingCachedData(false);
        setCachedAt(null);
        setErrorMessage(null);
        if (live.health.last_sync_at) {
          setLastSyncAt(live.health.last_sync_at);
          cursorRef.current = live.health.last_sync_at;
        }
        await saveSnapshot(snapshotKey, live);
      } catch (err) {
        const isNet = err instanceof ApiClientError && err.isNetworkFailure;
        if (isNet) {
          setBackendReachable(false);
        }
        const cached = await loadSnapshot<DashboardBundle>(snapshotKey);
        if (cached) {
          setBundle(cached.data);
          setCachedAt(cached.cachedAt);
          setIsUsingCachedData(true);
          setErrorMessage(
            isNet
              ? "Backend unreachable — serving latest IndexedDB cached snapshot."
              : err instanceof Error
                ? err.message
                : "Failed to refresh live data."
          );
        } else {
          setErrorMessage(
            err instanceof Error ? err.message : "Failed to load AquaSentinel telemetry."
          );
        }
      } finally {
        await reloadBrowserQueue();
        setLoading(false);
      }
    },
    [analyticsWindow, demoOfflineOverride, fetchLiveBundle, isAuthenticated, reloadBrowserQueue, snapshotKey]
  );

  const syncNow = useCallback(async (): Promise<SyncResponse | null> => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setBrowserOnline(false);
      setErrorMessage("Browser is offline. Queued events will synchronize automatically on reconnect.");
      return null;
    }
    if (demoOfflineOverride) {
      setErrorMessage("Turn off Offline Simulation Mode to flush pending browser events.");
      return null;
    }

    setSyncing(true);
    try {
      const queued = await listQueuedOfflineEvents();
      const eventsToSend = toSyncPayload(queued);
      const result = await apiClient.postSync({
        client_id: CLIENT_ID,
        last_sync_cursor: cursorRef.current,
        connectivity_action: "go_online",
        events: eventsToSend,
      });

      const rejectedKeys = new Set(result.errors.map((e) => e.event_id));
      const clearedIds = eventsToSend
        .map((e) => e.event_id)
        .filter((id) => !rejectedKeys.has(id));
      await removeQueuedEvents(clearedIds);
      await reloadBrowserQueue();

      setLastSyncResult(result);
      setLastSyncAt(result.server_timestamp);
      cursorRef.current = result.delta.cursor;
      setBackendReachable(true);
      setErrorMessage(
        result.errors.length > 0
          ? `Synced with ${result.errors.length} rejected item(s): ${result.errors[0].message}`
          : null
      );
      await refreshAll();
      return result;
    } catch (err) {
      if (err instanceof ApiClientError && err.isNetworkFailure) {
        setBackendReachable(false);
      }
      setErrorMessage(err instanceof Error ? err.message : "Synchronization failed.");
      return null;
    } finally {
      setSyncing(false);
    }
  }, [demoOfflineOverride, refreshAll, reloadBrowserQueue]);

  const toggleSimulatedOffline = useCallback(async () => {
    const nextOffline = !demoOfflineOverride;
    setDemoOfflineOverride(nextOffline);

    if (nextOffline) {
      try {
        await apiClient.postSync({
          client_id: CLIENT_ID,
          last_sync_cursor: cursorRef.current,
          connectivity_action: "go_offline",
          events: [],
        });
      } catch {
        // Browser-side simulation still functions if backend is also unreachable
      }
      setIsUsingCachedData(true);
      return;
    }

    // Restoring online mode -> flush both browser queue and backend SQLite outbox
    setSyncing(true);
    try {
      const queued = await listQueuedOfflineEvents();
      const eventsToSend = toSyncPayload(queued);
      const result = await apiClient.postSync({
        client_id: CLIENT_ID,
        last_sync_cursor: cursorRef.current,
        connectivity_action: "go_online",
        events: eventsToSend,
      });
      const rejectedKeys = new Set(result.errors.map((e) => e.event_id));
      await removeQueuedEvents(
        eventsToSend.map((e) => e.event_id).filter((id) => !rejectedKeys.has(id))
      );
      await reloadBrowserQueue();
      setLastSyncResult(result);
      setLastSyncAt(result.server_timestamp);
      setBackendReachable(true);
      setIsUsingCachedData(false);
      setErrorMessage(null);
      const live = await fetchLiveBundle(analyticsWindow);
      setBundle(live);
      await saveSnapshot(snapshotKey, live);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Reconnect sync failed.");
    } finally {
      setSyncing(false);
    }
  }, [analyticsWindow, demoOfflineOverride, fetchLiveBundle, reloadBrowserQueue, snapshotKey]);

  const dispatchSyncEvent = useCallback(
    async (event: SyncEventIn, label: string) => {
      const browserDisconnected =
        demoOfflineOverride || (typeof navigator !== "undefined" && !navigator.onLine);

      if (browserDisconnected) {
        await enqueueOfflineEvent({
          ...event,
          queued_at: new Date().toISOString(),
          label,
        });
        await reloadBrowserQueue();
        return;
      }

      try {
        const res = await apiClient.postSync({
          client_id: CLIENT_ID,
          last_sync_cursor: cursorRef.current,
          connectivity_action: "sync",
          events: [event],
        });
        setLastSyncResult(res);
        setLastSyncAt(res.server_timestamp);
        await refreshAll();
      } catch (err) {
        if (err instanceof ApiClientError && err.isNetworkFailure) {
          setBackendReachable(false);
          await enqueueOfflineEvent({
            ...event,
            queued_at: new Date().toISOString(),
            label,
          });
          await reloadBrowserQueue();
          setIsUsingCachedData(true);
          setErrorMessage("Connection lost — event saved locally to IndexedDB pending queue.");
          return;
        }
        throw err;
      }
    },
    [demoOfflineOverride, refreshAll, reloadBrowserQueue]
  );

  const acknowledgeIncident = useCallback(
    async (incidentId: string, status: string, notes: string) => {
      sequenceRef.current += 1;
      const nowIso = new Date().toISOString();
      const eventId = `ui-ack-${incidentId}-${Date.now()}`;
      await dispatchSyncEvent(
        {
          event_id: eventId,
          idempotency_key: eventId,
          event_type: "incident_acknowledge",
          observed_at: nowIso,
          sequence_no: sequenceRef.current,
          payload: {
            incident_id: incidentId,
            status,
            notes,
            actor: "operator_dashboard",
          },
        },
        `Incident ${incidentId} -> ${status}`
      );

      // Optimistically update local cached snapshot so offline operators see instant feedback
      setBundle((prev) => {
        if (!prev) return prev;
        const updatedIncidents = prev.incidents.incidents.map((inc) =>
          inc.id === incidentId ? { ...inc, status, updated_at: nowIso } : inc
        );
        const nextBundle: DashboardBundle = {
          ...prev,
          incidents: { ...prev.incidents, incidents: updatedIncidents },
        };
        void saveSnapshot(snapshotKey, nextBundle);
        return nextBundle;
      });
    },
    [dispatchSyncEvent, snapshotKey]
  );

  const queueDemoReadingBurst = useCallback(async () => {
    sequenceRef.current += 1;
    const nowIso = new Date().toISOString();
    const id = `sim-burst-${Date.now()}`;
    await dispatchSyncEvent(
      {
        event_id: id,
        idempotency_key: id,
        event_type: "sensor_reading",
        observed_at: nowIso,
        sequence_no: sequenceRef.current,
        payload: {
          node_id: "node-104",
          flow_lps: 41.6,
          pressure_bar: 2.04,
          status: "critical",
          is_abnormal: true,
          anomaly_reason: "Simulated offline-resilience burst telemetry on Trunk B4",
          data_source: "mock_adapter",
        },
      },
      "Telemetry sample: node-104 (2.04 bar)"
    );
  }, [dispatchSyncEvent]);

  const setAnalyticsWindow = useCallback(
    (win: "6h" | "24h" | "7d") => {
      setAnalyticsWindowState(win);
      void refreshAll(win);
    },
    [refreshAll]
  );

  const refreshRef = useRef(refreshAll);
  const syncNowRef = useRef(syncNow);
  const stateRef = useRef({ demoOfflineOverride, backendReachable, pendingCount: browserQueue.length });

  useEffect(() => {
    refreshRef.current = refreshAll;
    syncNowRef.current = syncNow;
    stateRef.current = {
      demoOfflineOverride,
      backendReachable,
      pendingCount: browserQueue.length,
    };
  }, [refreshAll, syncNow, demoOfflineOverride, backendReachable, browserQueue.length]);

  // Initial load + reload when authenticated user changes
  useEffect(() => {
    if (authLoading) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      if (!isAuthenticated) {
        setBundle(null);
        setErrorMessage(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      void refreshRef.current();
    });
    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, user?.id]);

  // Browser online/offline listeners + auto-reconnect probe
  useEffect(() => {
    const handleOnline = () => {
      setBrowserOnline(true);
      if (!stateRef.current.demoOfflineOverride && isAuthenticated) {
        void syncNowRef.current();
      }
    };
    const handleOffline = () => {
      setBrowserOnline(false);
      setIsUsingCachedData(true);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const interval = setInterval(() => {
      if (!isAuthenticated) return;
      const { demoOfflineOverride: isDemoOffline, backendReachable: reachable, pendingCount } =
        stateRef.current;
      if (isDemoOffline || (typeof navigator !== "undefined" && !navigator.onLine)) {
        return;
      }
      if (!reachable || pendingCount > 0) {
        void syncNowRef.current();
      }
    }, 12000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearInterval(interval);
    };
  }, [isAuthenticated]);

  const connectivityState: ConnectivityState = useMemo(() => {
    if (!browserOnline) return "browser_offline";
    if (demoOfflineOverride || bundle?.health.connectivity_mode === "simulated_offline") {
      return "simulated_offline";
    }
    if (!backendReachable) return "backend_unreachable";
    return "online";
  }, [backendReachable, browserOnline, bundle?.health.connectivity_mode, demoOfflineOverride]);

  const totalPendingEvents =
    browserQueue.length + (bundle?.health.pending_events ?? 0);

  const value: SyncContextValue = {
    bundle,
    analyticsWindow,
    setAnalyticsWindow,
    connectivityState,
    isOfflineActive: connectivityState !== "online",
    isUsingCachedData,
    cachedAt,
    lastSyncAt,
    browserQueue,
    totalPendingEvents,
    lastSyncResult,
    loading,
    syncing,
    errorMessage,
    refreshAll: () => refreshAll(),
    syncNow,
    toggleSimulatedOffline,
    dispatchSyncEvent,
    acknowledgeIncident,
    queueDemoReadingBurst,
  };

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): SyncContextValue {
  const ctx = useContext(SyncContext);
  if (!ctx) {
    throw new Error("useSync must be used inside SyncProvider.");
  }
  return ctx;
}
