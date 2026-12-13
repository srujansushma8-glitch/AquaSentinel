import { getStoredToken } from "@/lib/auth-storage";
import type {
  AnalyticsResponse,
  ErrorEnvelope,
  HealthResponse,
  IncidentDetailResponse,
  IncidentsListResponse,
  PrioritiesResponse,
  PublicNetworkPreviewResponse,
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
  readonly isTimeout: boolean;

  constructor(
    message: string,
    options: {
      status?: number;
      code?: string;
      requestId?: string;
      isNetworkFailure?: boolean;
      isTimeout?: boolean;
    } = {}
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = options.status ?? 0;
    this.code = options.code ?? "NETWORK_ERROR";
    this.requestId = options.requestId;
    this.isNetworkFailure = options.isNetworkFailure ?? false;
    this.isTimeout = options.isTimeout ?? false;
  }
}

interface RequestOptions extends RequestInit {
  timeoutMs?: number;
}

async function requestJson<T>(path: string, init?: RequestOptions): Promise<T> {
  const controller = new AbortController();
  const timeoutMs = init?.timeoutMs ?? (path.startsWith("/api/auth/") ? 15000 : 10000);
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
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
      const code = parsed?.error?.code ?? (response.status === 503 ? "BACKEND_UNAVAILABLE" : response.status === 504 ? "GATEWAY_TIMEOUT" : "HTTP_ERROR");
      const fallbackMessage =
        response.status === 401
          ? "Invalid email/employee ID or password."
          : response.status === 403
            ? "Access denied or account disabled."
            : response.status === 503
              ? "Backend or database service is currently unavailable."
              : response.status === 504
                ? "Backend authentication service timed out."
                : `API responded with status ${response.status}`;

      throw new ApiClientError(parsed?.error?.message ?? fallbackMessage, {
        status: response.status,
        code,
        requestId: parsed?.error?.request_id,
        isNetworkFailure: response.status === 503 || response.status === 504,
        isTimeout: response.status === 504 || code === "GATEWAY_TIMEOUT",
      });
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiClientError) {
      throw err;
    }
    const isTimeout = err instanceof Error && err.name === "AbortError";
    const message = isTimeout
      ? "Authentication request timed out. Please verify the FastAPI backend is responsive and try again."
      : "Backend service is unavailable. Ensure FastAPI is running on port 8000.";
    throw new ApiClientError(message, {
      status: isTimeout ? 408 : 0,
      code: isTimeout ? "REQUEST_TIMEOUT" : "BACKEND_UNAVAILABLE",
      isNetworkFailure: !isTimeout,
      isTimeout,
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
  getPublicNetworkPreview: () =>
    requestJson<PublicNetworkPreviewResponse>("/api/public/network-preview"),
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
