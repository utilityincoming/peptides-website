import type { SiteStatus } from "@/lib/schema";

const STATUS: Record<SiteStatus, { text: string; swatch: string }> = {
  live: { text: "Live", swatch: "bg-status-live" },
  offline: { text: "Offline", swatch: "bg-status-offline" },
  redirected: { text: "Redirected", swatch: "bg-status-redirected" },
  parked: { text: "Parked", swatch: "bg-status-parked" },
  unknown: { text: "Unknown", swatch: "bg-status-unknown" },
};

/** Reachability only. Colors avoid red and green so they do not read as a safety rating. */
export function StatusLabel({ status }: { status: SiteStatus }) {
  const { text, swatch } = STATUS[status];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span aria-hidden="true" className={`h-3 w-1 ${swatch}`} />
      {text}
    </span>
  );
}
