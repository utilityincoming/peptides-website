import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { publicationPreflight } from "../lib/publication";
import type { SiteRecord } from "../lib/schema";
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
