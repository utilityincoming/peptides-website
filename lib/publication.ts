import type { SiteRecord } from "./schema";
import { DISCLOSURE_FIELDS, SCALAR_FACTS } from "./schema";
import { validateRecord } from "./validate";

/** Local editorial checklist, not an automated approval or a safety score. */
export const HUMAN_REVIEW = [
  "Confirm website status, exact pages checked, date, and any redirects in a normal browser.",
  "Check each stated fact and source, registry date, site disclosure, and archive availability.",
  "Check official action follow-up; distinguish history from current disposition.",
  "Confirm the operator's affiliation disclosure, even when it remains null.",
  "Check neutral wording, corrections history, and absence of private personal information.",
  "Only the human reviewer may change draft to false after checking the record.",
] as const;

export function publicationPreflight(record: SiteRecord, today?: string) {
  // Test the existing publication rules without changing or writing the record.
  const candidate = { ...record, draft: false };
  const { issues } = validateRecord(candidate, `${record.domain}.json`, today);
  return {
    domain: record.domain,
    draft: record.draft,
    last_checked: record.last_checked,
    registered_on_recorded: record.registered_on !== null,
    disclosures_not_checked: DISCLOSURE_FIELDS.filter((field) => record.disclosures[field].result === "not_checked"),
    source_count: record.sources.length,
    public_action_count: record.public_actions.length,
    affiliation_recorded: record.affiliation !== null,
    publication_validation_issues: issues.map(({ field, reason }) => ({ field, reason })),
    human_review_required: true as const,
  };
}

export function waybackSearch(url: string) {
  return `https://web.archive.org/web/*/${url.split("#")[0]}`;
}

/** Local output only. Source IDs connect each item to the dated inventory below. */
export function draftChecklist(record: SiteRecord, today?: string) {
  if (!record.draft) throw new Error("Choose a draft record.");
  const review = publicationPreflight(record, today);
  const lines = [`## ${record.domain} (draft)`, "", "Publication validation"];
  for (const issue of review.publication_validation_issues) {
    lines.push(`- ${issue.field}: ${issue.reason}`);
  }
  if (!review.publication_validation_issues.length) lines.push("No validation issues. Human review still required.");

  function item(field: string, value: string | null, ids: string[]) {
    const refs = ids.length ? ` [${ids.join(", ")}]` : "";
    lines.push(`- [ ] ${field}: ${value ?? "not recorded"}${refs}`);
  }
  lines.push("", "Fields and source IDs");
  for (const field of SCALAR_FACTS) item(field, record[field], record.fact_sources[field]);
  for (const field of DISCLOSURE_FIELDS) {
    const { result, checked_on, source_ids } = record.disclosures[field];
    const observation = result === "not_checked" ? "not checked" :
      `${result === "found" ? "Found" : "Not found"} on the pages checked as of ${checked_on}`;
    item(`disclosures.${field}`, observation, source_ids);
  }
  item("affiliation", record.affiliation ? "operator disclosure recorded" : null, []);
  for (const list of ["public_actions", "similar_names", "history"] as const) {
    if (!record[list].length) item(list, "no entries recorded", []);
    record[list].forEach((entry, i) => {
      item(`${list}[${i}]`, "date" in entry ? entry.date : entry.domain, entry.source_ids);
    });
  }

  lines.push("", "Sources and archives");
  if (!record.sources.length) lines.push("No sources recorded.");
  for (const source of record.sources) {
    lines.push(`- [ ] [${source.id}] ${source.kind}, accessed ${source.accessed_on} · ${source.url}`);
    if (source.archive_url) lines.push(`  Verify recorded copy: ${source.archive_url}`);
    if (source.archive_note) lines.push(`  Archive note: ${source.archive_note}`);
    lines.push(`  Wayback search only: ${waybackSearch(source.url)}`);
  }
  lines.push("", "Manual checks", ...HUMAN_REVIEW.map((check) => `- [ ] ${check}`));
  return lines.join("\n");
}
