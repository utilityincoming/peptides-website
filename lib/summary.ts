import type { DISCLOSURE_FIELDS, SiteRecord, SiteStatus } from "./schema";
import { normalizeQuery } from "./search";

/** The part of a record sent to the browser for the table on the home page. */
export type RecordSummary = Pick<SiteRecord, "domain" | "draft" | "status" | "last_checked" | "registered_on"> & {
  source_count: number;
  affiliated: boolean;
  disclosures: Record<(typeof DISCLOSURE_FIELDS)[number], SiteRecord["disclosures"]["address"]["result"]>;
  checked_on: Record<(typeof DISCLOSURE_FIELDS)[number], string | null>;
  latest_change: { date: string; change: string } | null;
};

export function summarize(record: SiteRecord): RecordSummary {
  const latest = record.history.at(-1);
  return {
    domain: record.domain,
    source_count: record.sources.length,
    draft: record.draft,
    status: record.status,
    last_checked: record.last_checked,
    registered_on: record.registered_on,
    affiliated: record.affiliation !== null,
    disclosures: {
      legal_entity: record.disclosures.legal_entity.result,
      address: record.disclosures.address.result,
      testing_lab: record.disclosures.testing_lab.result,
      refund_policy: record.disclosures.refund_policy.result,
    },
    checked_on: {
      legal_entity: record.disclosures.legal_entity.checked_on,
      address: record.disclosures.address.checked_on,
      testing_lab: record.disclosures.testing_lab.checked_on,
      refund_policy: record.disclosures.refund_policy.checked_on,
    },
    latest_change: latest ? { date: latest.date, change: latest.change } : null,
  };
}

/** Sort orders use facts only. There is no order by quality, and none may be added. */
export const SORT_LABELS = {
  domain: "Domain, A to Z",
  registered: "Registered, oldest first",
  checked: "Last checked, newest first",
} as const;
export type SortOrder = keyof typeof SORT_LABELS;

export function selectRecords(
  records: RecordSummary[],
  { input, status, sort }: { input: string; status: SiteStatus | "all"; sort: SortOrder },
): RecordSummary[] {
  const query = normalizeQuery(input);
  const byDomain = (a: RecordSummary, b: RecordSummary) => (a.domain < b.domain ? -1 : a.domain > b.domain ? 1 : 0);
  // ISO dates compare as text. Records without a date go last.
  const byDate = (a: string | null, b: string | null, direction: 1 | -1) => {
    if (a === b) return 0;
    if (a === null) return 1;
    if (b === null) return -1;
    return a < b ? -direction : direction;
  };
  return records
    .filter((record) => record.domain.includes(query) && (status === "all" || record.status === status))
    .sort((a, b) => {
      if (sort === "registered") return byDate(a.registered_on, b.registered_on, 1) || byDomain(a, b);
      if (sort === "checked") return byDate(a.last_checked, b.last_checked, -1) || byDomain(a, b);
      return byDomain(a, b);
    });
}
