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
      return "bg-red-500/15 text-red-300 border border-red-500/35";
    case "high":
      return "bg-amber-500/15 text-amber-300 border border-amber-500/35";
    case "medium":
      return "bg-sky-500/15 text-sky-300 border border-sky-500/35";
    default:
      return "bg-emerald-500/15 text-emerald-300 border border-emerald-500/35";
  }
}

export function getStatusStyle(status: string): string {
  switch (status.toLowerCase()) {
    case "online":
    case "normal":
    case "resolved":
    case "available":
    case "synced":
      return "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30";
    case "warning":
    case "degraded":
    case "investigating":
    case "on_standby":
    case "buffered_offline":
      return "bg-amber-500/15 text-amber-300 border border-amber-500/30";
    case "critical":
    case "active":
    case "suspected_leak":
      return "bg-red-500/15 text-red-300 border border-red-500/35";
    case "acknowledged":
      return "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30";
    default:
      return "bg-slate-500/20 text-slate-300 border border-slate-500/30";
  }
}
