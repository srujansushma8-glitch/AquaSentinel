export const DASHBOARD_ROUTE =
  process.env.NEXT_PUBLIC_DASHBOARD_ROUTE || "/dashboard";

export const GITHUB_URL =
  process.env.NEXT_PUBLIC_GITHUB_URL?.trim() || "";

export const BACKEND_API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

export const SIMULATION_API_URL =
  process.env.NEXT_PUBLIC_SIMULATION_API_URL?.replace(/\/$/, "") || "";

export const API_BASE_URL =
  SIMULATION_API_URL || "http://127.0.0.1:8001/api/v1";

/** Fetch live WNTR demo payload only when a simulation endpoint is configured or active. */
export async function fetchPipelineDemoPayload<T>(signal?: AbortSignal): Promise<T | null> {
  try {
    if (!SIMULATION_API_URL) {
      const healthRes = await fetch(`${BACKEND_API_BASE}/api/health`, {
        signal,
        cache: "no-store",
      });
      if (!healthRes.ok) return null;
      const health = (await healthRes.json()) as { data_source?: string };
      if (health.data_source !== "srujan_engine") return null;
    }

    const res = await fetch(`${API_BASE_URL}/pipeline/demo?seed=42&node_count=45`, {
      signal,
      cache: "no-store",
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}
