export const DEFAULT_API_URL = "https://aquasentinel-api-l84y.onrender.com";

function normalizeBaseUrl(raw?: string): string {
  return (raw || "").trim().replace(/\/+$/, "");
}

export const DASHBOARD_ROUTE =
  process.env.NEXT_PUBLIC_DASHBOARD_ROUTE || "/dashboard";

export const GITHUB_URL =
  process.env.NEXT_PUBLIC_GITHUB_URL?.trim() || "";

export const BACKEND_API_BASE =
  normalizeBaseUrl(process.env.NEXT_PUBLIC_API_URL) ||
  normalizeBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL) ||
  DEFAULT_API_URL;

export const SIMULATION_API_URL = normalizeBaseUrl(
  process.env.NEXT_PUBLIC_SIMULATION_API_URL
);

export const API_BASE_URL = SIMULATION_API_URL;

/** Fetch live WNTR demo payload only when an external simulation endpoint is explicitly configured. */
export async function fetchPipelineDemoPayload<T>(signal?: AbortSignal): Promise<T | null> {
  if (!SIMULATION_API_URL) {
    return null;
  }

  try {
    const res = await fetch(`${SIMULATION_API_URL}/pipeline/demo?seed=42&node_count=45`, {
      signal,
      cache: "no-store",
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}
