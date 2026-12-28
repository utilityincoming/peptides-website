import { STATUS_LABELS } from "@/lib/labels";
import type { SiteStatus } from "@/lib/schema";

const SWATCH: Record<SiteStatus, string> = {
  live: "bg-status-live",
  offline: "bg-status-offline",
  redirected: "bg-status-redirected",
  parked: "bg-status-parked",
  unknown: "bg-status-unknown",
};

/** Reachability only. Colors avoid red and green so they do not read as a safety rating. */
export function StatusLabel({ status }: { status: SiteStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span aria-hidden="true" className={`h-3 w-1 ${SWATCH[status]}`} />
      {STATUS_LABELS[status]}
    </span>
  );
}
