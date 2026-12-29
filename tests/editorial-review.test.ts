import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, it, vi } from "vitest";
import { editorialReview, queueOptions, sourceAges } from "../lib/editorial-review";
import { renderWorkspace } from "../lib/review-workspace";
import type { SiteRecord } from "../lib/schema";

function fixture(): SiteRecord {
  const file = path.join(import.meta.dirname, "fixtures/fact-without-source/pass/example.com.json");
  return JSON.parse(readFileSync(file, "utf8"));
}

it("uses elapsed UTC days including the exact reminder boundary and leap day", () => {
  const r = fixture();
  expect(sourceAges(r, "2026-02-08")[0]).toMatchObject({ age_days: 29, reminder: false });
  expect(sourceAges(r, "2026-02-09")[0]).toMatchObject({ age_days: 30, reminder: true });
  r.sources[0]!.accessed_on = "2024-02-28";
  expect(sourceAges(r, "2024-03-01", 2)[0]).toMatchObject({ age_days: 2, reminder: true });
});

it("links a reminder only to cited fields, including historical uses", () => {
  const r = fixture();
  r.history.push({ date: "2026-01-10", change: "Example entry", source_ids: ["home"] });
  const [home, registry] = sourceAges(r, "2026-02-09");
  expect(home?.fields).toEqual(expect.arrayContaining(["status", "disclosures.legal_entity", "history[0]"]));
  expect(registry?.fields).toEqual(["registered_on"]);
});

it("separates draft validation from dates and never changes the input", () => {
  const records = [fixture(), fixture(), fixture()];
  records[1]!.draft = true;
  records[2]!.draft = true;
  records[2]!.last_checked = null;
  const before = structuredClone(records);
  const { summary, reminders } = editorialReview(records, 30, "2026-02-09");
  expect(summary).toMatchObject({
    published: 1, remaining_to_25: 24, drafts_requiring_human_review: 2,
    drafts_with_publication_issues: 1, drafts_without_publication_issues: 1,
    drafts_with_issues_by_field: { last_checked: 1 },
    source_entries: 6, published_source_reminders: 2, draft_source_reminders: 4,
  });
  expect(JSON.stringify(summary)).not.toContain("example.com");
  expect(JSON.stringify(reminders)).not.toContain("https://");
  expect(records).toEqual(before);
});

it("handles an empty register, missing sources and a completed milestone", () => {
  expect(editorialReview([]).summary.remaining_to_25).toBe(25);
  const r = fixture();
  r.sources = [];
  expect(sourceAges(r, "2026-02-09")).toEqual([]);
  expect(editorialReview(Array.from({ length: 26 }, fixture)).summary.remaining_to_25).toBe(0);
});

it("rejects invalid options instead of falling back to detailed output", () => {
  expect(queueOptions([])).toEqual({ summary: false, days: 30 });
  expect(queueOptions(["--days", "14", "--summary"])).toEqual({ summary: true, days: 14 });
  for (const args of [["--days"], ["--days", "0"], ["--days", "1.2"], ["--summary", "--summary"], ["--other"]]) {
    expect(queueOptions(args)).toBeNull();
  }
});

it("provides distinct offline workspace filters for both types of follow-up", () => {
  const r = fixture();
  r.draft = true;
  r.last_checked = null;
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-02-09T00:00:00Z"));
  let html: string;
  try {
    html = renderWorkspace([r])!;
  } finally {
    vi.useRealTimers();
  }
  expect(html).toContain('id="issues"');
  expect(html).toContain('id="reminders"');
  expect(html).toContain("Source reminders: 2");
  expect(html).toContain("Review reminder");
});

it("keeps numbered planning slots local and out of single-domain worksheets", () => {
  const live = fixture();
  const draft = { ...fixture(), domain: "draft.example.com", draft: true, last_checked: null };
  const html = renderWorkspace([draft, live])!;
  expect(html).toContain("First 25 records · 1 published · 24 remaining");
  expect(html.match(/Open slot/g)).toHaveLength(23);
  expect(html).toContain('href="#draft-draft.example.com"');
  expect(html).toContain('id="draft-draft.example.com"');
  expect(html).toContain("Resolve validation issues");
  expect(renderWorkspace([draft, live], draft.domain)).not.toContain('id="backlog"');
});
