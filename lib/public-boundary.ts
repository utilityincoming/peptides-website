import type { SiteRecord } from "./schema";

// Scan raw responses too. Planning data can appear in hydration payloads
// without being visible on screen. Never echo matched values in diagnostics.
const planning = /remaining_to_25|drafts_requiring_human_review|drafts_with(?:out)?_publication_issues|drafts_with_issues_by_field|draft_source_reminders|publication_validation_issues|review:queue|id=["']backlog["']|first 25 records\s*·/i;

export function publicBoundary(records: readonly Pick<SiteRecord, "domain" | "draft">[]) {
  const published = new Set(records.filter(r => !r.draft).map(r => "/site/" + r.domain));
  const drafts = new Set(records.filter(r => r.draft).map(r => r.domain.toLowerCase()));

  return (path: string, body: string): string[] => {
    const issues: string[] = [];
    if (planning.test(body)) issues.push("editorial planning data");

    // Record observations may legitimately cite another domain.
    if (["/", "/dataset", "/corrections", "/methodology"].includes(path)) {
      const hosts = body.toLowerCase().match(/[\w-]+(?:\.[\w-]+)+/g) ?? [];
      if (hosts.some(host => drafts.has(host) || drafts.has(host.replace(/^www\./, "")))) {
        issues.push("unpublished domain");
      }
    }
    if (path === "/") {
      if (/<progress\b|hand-checked records|toward the first 25/i.test(body)) {
        issues.push("editorial progress indicator");
      }
      const links = new Set(Array.from(body.matchAll(/href="(\/site\/[^"#]+)(?:#[^"]*)?"/g), m => m[1]!));
      if (links.size !== published.size || [...published].some(link => !links.has(link))) {
        issues.push("record links differ from published set");
      }
    }
    return issues;
  };
}
