import type {
  AnalyticsResponse,
  ErrorEnvelope,
  HealthResponse,
  IncidentDetailResponse,
  IncidentsListResponse,
  PrioritiesResponse,
  ReadingsResponse,
  RecommendationsResponse,
  SensorsResponse,
  SyncDiagnosticsResponse,
  SyncPushRequest,
  SyncResponse,
  WardsResponse,
} from "@/types/api";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId?: string;
  readonly isNetworkFailure: boolean;

  constructor(
    message: string,
    options: {
      status?: number;
      code?: string;
      requestId?: string;
      isNetworkFailure?: boolean;
    } = {}
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = options.status ?? 0;
    this.code = options.code ?? "NETWORK_ERROR";
    this.requestId = options.requestId;
    this.isNetworkFailure = options.isNetworkFailure ?? false;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      let parsed: ErrorEnvelope | null = null;
      try {
        parsed = (await response.json()) as ErrorEnvelope;
      } catch {
        parsed = null;
      }
      throw new ApiClientError(
        parsed?.error?.message ?? `API responded with status ${response.status}`,
        {
          status: response.status,
          code: parsed?.error?.code ?? "HTTP_ERROR",
          requestId: parsed?.error?.request_id,
          isNetworkFailure: false,
        }
      );
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiClientError) {
      throw err;
    }
    const message =
      err instanceof Error && err.name === "AbortError"
        ? "Backend API request timed out."
        : "Unable to reach AquaSentinel FastAPI backend.";
    throw new ApiClientError(message, {
      status: 0,
      code: "OFFLINE_OR_UNREACHABLE",
      isNetworkFailure: true,
    });
  } finally {
    clearTimeout(timeout);
  }
}

export const apiClient = {
  baseUrl: API_BASE,
  getHealth: () => requestJson<HealthResponse>("/api/health"),
  getWards: () => requestJson<WardsResponse>("/api/wards"),
  getSensors: (params?: { ward_id?: string; status?: string }) => {
    const q = new URLSearchParams();
    if (params?.ward_id) q.set("ward_id", params.ward_id);
    if (params?.status) q.set("status", params.status);
    const suffix = q.toString() ? `?${q.toString()}` : "";
    return requestJson<SensorsResponse>(`/api/sensors${suffix}`);
  },
  getReadings: (params?: {
    node_id?: string;
    ward_id?: string;
    abnormal_only?: boolean;
    limit?: number;
  }) => {
    const q = new URLSearchParams();
    if (params?.node_id) q.set("node_id", params.node_id);
    if (params?.ward_id) q.set("ward_id", params.ward_id);
    if (params?.abnormal_only) q.set("abnormal_only", "true");
    if (params?.limit) q.set("limit", String(params.limit));
    const suffix = q.toString() ? `?${q.toString()}` : "";
    return requestJson<ReadingsResponse>(`/api/readings${suffix}`);
  },
  getIncidents: (params?: { ward_id?: string; severity?: string; status?: string }) => {
    const q = new URLSearchParams();
    if (params?.ward_id) q.set("ward_id", params.ward_id);
    if (params?.severity) q.set("severity", params.severity);
    if (params?.status) q.set("status", params.status);
    const suffix = q.toString() ? `?${q.toString()}` : "";
    return requestJson<IncidentsListResponse>(`/api/incidents${suffix}`);
  },
  getIncidentDetail: (id: string) =>
    requestJson<IncidentDetailResponse>(`/api/incidents/${encodeURIComponent(id)}`),
  getPriorities: () => requestJson<PrioritiesResponse>("/api/priorities"),
  getRecommendations: (incidentId?: string) => {
    const suffix = incidentId ? `?incident_id=${encodeURIComponent(incidentId)}` : "";
    return requestJson<RecommendationsResponse>(`/api/recommendations${suffix}`);
  },
  getAnalytics: (window: "6h" | "24h" | "7d" = "24h") =>
    requestJson<AnalyticsResponse>(`/api/analytics?window=${window}`),
  postSync: (body: SyncPushRequest) =>
    requestJson<SyncResponse>("/api/sync", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getSyncDiagnostics: () => requestJson<SyncDiagnosticsResponse>("/api/sync/status"),
};
