import type { SiteRecord } from "./schema";
import { DISCLOSURE_FIELDS } from "./schema";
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
