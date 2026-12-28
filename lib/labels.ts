import type { DISCLOSURE_FIELDS, Disclosure, SiteStatus } from "./schema";

export const STATUS_LABELS: Record<SiteStatus, string> = {
  live: "Live",
  offline: "Offline",
  redirected: "Redirected",
  parked: "Parked",
  unknown: "Unknown",
};

export const DISCLOSURE_LABELS: Record<(typeof DISCLOSURE_FIELDS)[number], string> = {
  legal_entity: "Legal entity",
  address: "Address",
  testing_lab: "Testing lab",
  refund_policy: "Refund policy",
};

export const RESULT_LABELS: Record<Disclosure["result"], string> = {
  found: "Found",
  not_found: "Not found",
  not_checked: "Not checked",
};
