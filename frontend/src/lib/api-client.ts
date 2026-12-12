import { getStoredToken } from "@/lib/auth-storage";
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
import type {
  AuthSessionResponse,
  DemoAccountsResponse,
  ForgotPasswordResponse,
  RoleName,
  UserProfile,
  UsersListResponse,
} from "@/types/auth";

const EXPLICIT_API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "";

function resolveEndpointUrl(path: string): string {
  if (EXPLICIT_API_BASE) {
    return `${EXPLICIT_API_BASE}${path}`;
  }
  if (typeof window !== "undefined") {
    return path.startsWith("/api") ? `/backend-api${path.slice(4)}` : `/backend-api${path}`;
  }
  return `http://127.0.0.1:8000${path}`;
}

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
  const timeout = setTimeout(() => controller.abort(), 5000);
  const token = getStoredToken();

  try {
    const response = await fetch(resolveEndpointUrl(path), {
      ...init,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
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
  baseUrl: EXPLICIT_API_BASE || "/backend-api",

  // Auth & RBAC endpoints
  login: (body: { identifier: string; password: string; remember_me: boolean }) =>
    requestJson<AuthSessionResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  demoLogin: (role: RoleName) =>
    requestJson<AuthSessionResponse>("/api/auth/demo-login", {
      method: "POST",
      body: JSON.stringify({ role }),
    }),
  getDemoAccounts: () => requestJson<DemoAccountsResponse>("/api/auth/demo-accounts"),
  logout: () => requestJson<{ message: string }>("/api/auth/logout", { method: "POST" }),
  me: () => requestJson<UserProfile>("/api/auth/me"),
  forgotPassword: (identifier: string) =>
    requestJson<ForgotPasswordResponse>("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ identifier }),
    }),
  resetPassword: (token: string, newPassword: string) =>
    requestJson<{ message: string }>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, new_password: newPassword }),
    }),
  listUsers: () => requestJson<UsersListResponse>("/api/auth/users"),
  createUser: (body: {
    employee_id: string;
    email: string;
    full_name: string;
    role: RoleName;
    password: string;
    assigned_ward_id?: string | null;
    assigned_team_id?: string | null;
  }) =>
    requestJson<UserProfile>("/api/auth/users", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateUser: (
    userId: string,
    body: {
      role?: RoleName;
      assigned_ward_id?: string | null;
      assigned_team_id?: string | null;
      is_active?: boolean;
    }
  ) =>
    requestJson<UserProfile>(`/api/auth/users/${encodeURIComponent(userId)}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  // Operational endpoints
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
  approveIncident: (id: string) =>
    requestJson<IncidentDetailResponse>(`/api/incidents/${encodeURIComponent(id)}/approve`, {
      method: "POST",
    }),
  updateRepairStatus: (id: string, status: string, notes: string) =>
    requestJson<IncidentDetailResponse>(
      `/api/incidents/${encodeURIComponent(id)}/repair-status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status, notes }),
      }
    ),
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
