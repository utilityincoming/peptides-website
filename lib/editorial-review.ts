import { publicationPreflight } from "./publication";
import { DISCLOSURE_FIELDS, SCALAR_FACTS, type SiteRecord } from "./schema";
import { todayUtc } from "./validate";

export const REMINDER_DAYS = 30;
export const MILESTONE = 25;

export function queueOptions(args: string[]) {
  let summary = false;
  let days: number | undefined;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--summary" && !summary) {
      summary = true;
    } else if (args[i] === "--days" && days === undefined) {
      const value = args[++i] ?? "";
      if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) return null;
      days = Number(value);
    } else return null;
  }
  return { summary, days: days ?? REMINDER_DAYS };
}

// Validated ISO dates are UTC calendar days. An old citation may document historical events.
export function sourceAges(record: SiteRecord, today: string, days = REMINDER_DAYS) {
  return record.sources.map(({ id, accessed_on }) => {
    const age_days = (Date.parse(today) - Date.parse(accessed_on)) / 86_400_000;
    const fields: string[] = SCALAR_FACTS.filter((field) => record.fact_sources[field].includes(id));
    for (const field of DISCLOSURE_FIELDS) {
      if (record.disclosures[field].source_ids.includes(id)) fields.push("disclosures." + field);
    }
    for (const key of ["public_actions", "similar_names", "history"] as const) {
      record[key].forEach((item, i) => {
        if (item.source_ids.includes(id)) fields.push(key + "[" + i + "]");
      });
    }
    return { id, accessed_on, age_days, reminder: age_days >= days, fields };
  });
}

export function editorialReview(records: readonly SiteRecord[], days = REMINDER_DAYS, today = todayUtc()) {
  const drafts = records.filter((record) => record.draft).map((record) => publicationPreflight(record, today));
  const published = records.length - drafts.length;
  const inventory = records.map((record) => ({
    domain: record.domain,
    draft: record.draft,
    sources: sourceAges(record, today, days),
  }));
  const reminders = inventory.flatMap(({ domain, draft, sources }) =>
    sources.filter((source) => source.reminder).map((source) => ({ domain, draft, ...source })));
  // Count each draft once per field, even if a list contains multiple uncited items.
  const byField = new Map<string, number>();
  for (const draft of drafts) {
    const fields = draft.publication_validation_issues.map(({ field }) => field.replace(/\[\d+\]/g, "[]"));
    for (const field of new Set(fields)) byField.set(field, (byField.get(field) ?? 0) + 1);
  }
  const summary = {
    as_of_utc: today,
    published,
    remaining_to_25: Math.max(0, MILESTONE - published),
    drafts_requiring_human_review: drafts.length,
    drafts_with_publication_issues: drafts.filter((d) => d.publication_validation_issues.length > 0).length,
    drafts_without_publication_issues: drafts.filter((d) => !d.publication_validation_issues.length).length,
    drafts_with_issues_by_field: Object.fromEntries(byField),
    reminder_days: days,
    source_entries: inventory.reduce((sum, row) => sum + row.sources.length, 0),
    published_source_reminders: reminders.filter((row) => !row.draft).length,
    draft_source_reminders: reminders.filter((row) => row.draft).length,
  };
  return { summary, drafts, reminders };
}
