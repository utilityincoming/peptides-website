import { z } from "zod";
import { publicationPreflight } from "./publication";
import { domainSchema, statusSchema, type SiteRecord } from "./schema";
import { todayUtc, validateRecord } from "./validate";

const page = z.url({ protocol: /^https?$/ }).refine((value) => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return !url.username && !url.password && !url.search;
}, "Use a public page without credentials or query parameters");

const visit = z.strictObject({
  domain: domainSchema,
  human_confirmed: z.literal(true),
  checked_on: z.iso.date(),
  status: statusSchema,
  redirects_to: domainSchema.nullable(),
  page_url: page,
  observation: z.string().trim().min(1),
  archive_url: page.nullable(),
  archive_note: z.string().trim().min(1).nullable(),
});

export function visitWorksheet(records: readonly SiteRecord[]) {
  return records.filter((r) => r.draft && r.last_checked === null).map(({ domain }) => ({
    domain, human_confirmed: false, checked_on: null, status: null, redirects_to: null,
    page_url: null, observation: null, archive_url: null, archive_note: null,
  }));
}

// Only an explicitly confirmed human entry can supply the date and status.
// Never promote a source access date, a probe result or a previous draft status.
export function previewVisits(records: readonly SiteRecord[], input: unknown, today = todayUtc()) {
  if (!Array.isArray(input) || !input.length) throw new Error("Expected a non-empty visit array.");
  const seen = new Set<string>();
  return input.map((raw, i) => {
    const row = "Visit " + (i + 1);
    const result = visit.safeParse(raw);
    if (!result.success) {
      const fields = result.error.issues.map((issue) => issue.path.join(".") || "row");
      throw new Error(row + " · check " + fields.join(", "));
    }
    const v = result.data;
    const r = records.find((record) => record.domain === v.domain);
    if (!r?.draft || r.last_checked !== null || seen.has(v.domain)) {
      throw new Error(row + " · expected a unique draft awaiting a visit");
    }
    seen.add(v.domain);
    const host = new URL(v.page_url).hostname;
    if (host !== r.domain && !host.endsWith("." + r.domain)) {
      throw new Error(row + " · cite the page visited on the recorded domain");
    }
    if (v.redirects_to === r.domain) throw new Error(row + " · check the redirect destination");
    if (r.last_seen_online && v.checked_on < r.last_seen_online) {
      throw new Error(row + " · visit predates the recorded online observation");
    }
    const id = "visit-" + v.checked_on;
    const candidate: SiteRecord = {
      ...r,
      status: v.status,
      last_checked: v.checked_on,
      redirects_to: v.redirects_to,
      fact_sources: {
        ...r.fact_sources, status: [id], last_checked: [id], redirects_to: v.redirects_to ? [id] : [],
      },
      history: [...r.history, { date: v.checked_on, change: v.observation, source_ids: [id] }],
      sources: [...r.sources, {
        id, kind: "other", url: v.page_url, accessed_on: v.checked_on,
        archive_url: v.archive_url, archive_note: v.archive_note,
      }],
    };
    const { issues } = validateRecord(candidate, r.domain + ".json", today);
    if (issues.length) throw new Error(row + " · check " + issues.map((issue) => issue.field).join(", "));
    return { candidate, review: publicationPreflight(candidate, today) };
  });
}
