export function formatShortTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function formatUtcDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function getSeverityStyle(severity: string): string {
  switch (severity.toLowerCase()) {
    case "critical":
      return "bg-red-50 text-red-700 border border-red-200";
    case "high":
      return "bg-amber-50 text-amber-800 border border-amber-200";
    case "medium":
      return "bg-[#EAF4FC] text-[#1675D1] border border-[#B8D4EE]";
    default:
      return "bg-emerald-50 text-emerald-700 border border-emerald-200";
  }
}

export function getStatusStyle(status: string): string {
  switch (status.toLowerCase()) {
    case "online":
    case "normal":
    case "resolved":
    case "available":
    case "synced":
      return "bg-emerald-50 text-emerald-700 border border-emerald-200";
    case "warning":
    case "degraded":
    case "investigating":
    case "on_standby":
    case "buffered_offline":
      return "bg-amber-50 text-amber-800 border border-amber-200";
    case "critical":
    case "active":
    case "suspected_leak":
      return "bg-red-50 text-red-700 border border-red-200";
    case "acknowledged":
      return "bg-[#EAF4FC] text-[#1675D1] border border-[#B8D4EE]";
    default:
      return "bg-slate-100 text-slate-700 border border-slate-200";
  }
}
