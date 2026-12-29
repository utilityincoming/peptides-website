import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { draftChecklist, publicationPreflight, waybackSearch } from "../lib/publication";
import type { SiteRecord } from "../lib/schema";
import { getRecords } from "../lib/records";
import { pageMetadata } from "../lib/site";

const fixture = () => JSON.parse(readFileSync(path.join(import.meta.dirname, "fixtures/fact-without-source/pass/example.com.json"), "utf8")) as SiteRecord;
const TODAY = "2026-01-15";

describe("publication preflight", () => {
  it("reports blockers that would otherwise be allowed on a draft, without altering it", () => {
    const record = fixture();
    record.draft = true;
    record.last_checked = null;
    record.fact_sources.status = [];
    const before = JSON.stringify(record);
    const result = publicationPreflight(record, TODAY);
    expect(result.publication_validation_issues.map((issue) => issue.field)).toContain("last_checked");
    expect(result.publication_validation_issues.map((issue) => issue.field)).toContain("status");
    expect(result.human_review_required).toBe(true);
    expect(JSON.stringify(record)).toBe(before);
  });

  it("requires human review even if the would-be published record passes validation", () => {
    const record = fixture();
    record.draft = true;
    expect(publicationPreflight(record, TODAY)).toMatchObject({
      draft: true, publication_validation_issues: [], human_review_required: true,
    });
  });
});

describe("page metadata", () => {
  const page = { title: "Record", description: "Record", path: "/site/example.com" };
  it("never permits indexing a draft, even when SITE_PUBLIC is true", () => {
    vi.stubEnv("SITE_PUBLIC", "true");
    vi.stubEnv("NODE_ENV", "production");
    try {
      expect(pageMetadata({ ...page, draft: true }).robots).toEqual({ index: false, follow: false });
      expect(pageMetadata(page).robots).toEqual({ index: true, follow: true });
      vi.stubEnv("NODE_ENV", "development");
      expect(pageMetadata(page).robots).toEqual({ index: false, follow: false });
    } finally { vi.unstubAllEnvs(); }
  });
});

describe("local draft checklist", () => {
  it("keeps scoped absences, unchecked fields and archive searches distinct", () => {
    const record = JSON.parse(readFileSync(path.join(import.meta.dirname, "fixtures/history-order/pass/example.com.json"), "utf8")) as SiteRecord;
    expect(() => draftChecklist(record, TODAY)).toThrow("Choose a draft");
    record.draft = true;
    record.last_checked = null;
    const output = draftChecklist(record, TODAY);
    expect(output).toContain("last_checked: is required");
    expect(output).toContain("Not found on the pages checked as of 2026-01-10 [home]");
    expect(output).toContain("disclosures.testing_lab: not checked");
    expect(output).toContain("Verify recorded copy: https://web.archive.org/web/20260110000000/");
    expect(output).toContain("Archive note: Registry responses are not archived.");
    expect(waybackSearch("https://example.com/a?q=1#section")).toBe("https://web.archive.org/web/*/https://example.com/a?q=1");
  });

  it("covers all current drafts and every source without modifying records", () => {
    const records = getRecords(undefined, true);
    const before = JSON.stringify(records);
    for (const record of records.filter((r) => r.draft)) {
      const output = draftChecklist(record);
      for (const field of Object.keys(record.disclosures)) expect(output).toContain(`disclosures.${field}:`);
      for (const source of record.sources) {
        expect(output).toContain(`[${source.id}] ${source.kind}, accessed ${source.accessed_on}`);
        expect(output).toContain(waybackSearch(source.url));
      }
      for (const issue of publicationPreflight(record).publication_validation_issues) {
        expect(output).toContain(`${issue.field}: ${issue.reason}`);
      }
    }
    expect(JSON.stringify(records)).toBe(before);
  });
});
