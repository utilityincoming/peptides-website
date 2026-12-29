import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { getRecords } from "../lib/records";
import type { SiteRecord } from "../lib/schema";
import { previewVisits, visitWorksheet } from "../lib/visit-review";

function draft(): SiteRecord {
  const file = path.join(import.meta.dirname, "fixtures/fact-without-source/pass/example.com.json");
  const r: SiteRecord = JSON.parse(readFileSync(file, "utf8"));
  r.draft = true;
  r.last_checked = null;
  r.fact_sources.last_checked = [];
  r.fact_sources.status = [];
  return r;
}

const entry = {
  domain: "example.com", checked_on: "2026-01-11", status: "live", human_confirmed: true,
  page_url: "https://www.example.com/", redirects_to: null, observation: "The home page loaded.",
  archive_url: null, archive_note: "No copy captured.",
};
const today = "2026-01-12";

it("leaves every visit field blank for the outstanding drafts only", () => {
  const records = getRecords(undefined, true);
  const rows = visitWorksheet(records);
  expect(rows.map((r) => r.domain)).toEqual(records.filter((r) => r.draft && !r.last_checked).map((r) => r.domain));
  for (const { domain, human_confirmed, ...fields } of rows) {
    expect(domain).toBeTruthy();
    expect(human_confirmed).toBe(false);
    expect(Object.values(fields).every((field) => field === null)).toBe(true);
  }
});

it("keeps evidence and draft flags intact and cites the supplied visit", () => {
  const r = draft();
  const before = structuredClone(r);
  const { candidate, review } = previewVisits([r], [entry], today)[0]!;
  expect(r).toEqual(before);
  expect(candidate.draft).toBe(true);
  expect(candidate.last_checked).toBe(entry.checked_on);
  expect(candidate.last_seen_online).toBe(r.last_seen_online);
  expect(candidate.sources.slice(0, -1)).toEqual(r.sources);
  expect(candidate.sources.at(-1)?.url).toBe(entry.page_url);
  expect(candidate.history.at(-1)?.change).toBe(entry.observation);
  expect(candidate.fact_sources.status).toEqual(["visit-2026-01-11"]);
  expect(candidate.fact_sources.last_checked).toEqual(candidate.fact_sources.status);
  expect(review.publication_validation_issues).toEqual([]);
  expect(review.human_review_required).toBe(true);
});

it("requires and cites a redirect destination", () => {
  const redirect = { ...entry, status: "redirected", observation: "The home page redirected to example.org." };
  expect(() => previewVisits([draft()], [redirect], today)).toThrow();
  const { candidate } = previewVisits([draft()], [{ ...redirect, redirects_to: "example.org" }], today)[0]!;
  expect(candidate.fact_sources.redirects_to).toEqual(candidate.fact_sources.status);
});

it.each([
  { human_confirmed: false }, { checked_on: null }, { checked_on: "2026-02-01" },
  { checked_on: "2026-01-09" }, { status: null }, { archive_note: null }, { observation: "" },
  { page_url: "https://example.com.invalid/" }, { page_url: "https://example.com/?token=private" },
  { page_url: "https://user:private@example.com/" }, { archive_url: "invalid" },
  { redirects_to: "example.org" }, { draft: false }, { domain: "unknown.example" },
])("rejects unsupported input %# without printing field values", (change) => {
  expect(() => previewVisits([draft()], [{ ...entry, ...change }], today)).toThrow(/^Visit 1 · (?!.*private)/);
});

it("rejects duplicate visits, previously checked drafts and published records", () => {
  expect(() => previewVisits([draft()], [entry, entry], today)).toThrow();
  expect(() => previewVisits([{ ...draft(), last_checked: today }], [entry], today)).toThrow();
  expect(() => previewVisits([{ ...draft(), draft: false }], [entry], today)).toThrow();
});

it("runs both CLI steps on an isolated fixture without editing the original", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "visit-test-"));
  try {
    const sites = path.join(dir, "data", "sites");
    mkdirSync(sites, { recursive: true });
    const file = path.join(sites, "example.com.json");
    const before = JSON.stringify(draft());
    writeFileSync(file, before);
    const run = (...args: string[]) => execFileSync(process.execPath, [
      "--import", pathToFileURL(createRequire(import.meta.url).resolve("tsx")).href, path.resolve("scripts/review-visits.ts"), ...args,
    ], {
      cwd: dir, encoding: "utf8", env: { ...process.env, TMPDIR: dir, TMP: dir, TEMP: dir },
    }).trim().split("\n").at(-1)!;
    const worksheet = run();
    expect(path.dirname(path.dirname(worksheet))).toBe(dir);
    expect(JSON.parse(readFileSync(worksheet, "utf8"))).toEqual(visitWorksheet([draft()]));
    writeFileSync(worksheet, JSON.stringify([entry]));
    const folder = run("--preview", worksheet);
    expect(path.dirname(folder)).toBe(dir);
    const preview = JSON.parse(readFileSync(path.join(folder, "example.com.json"), "utf8"));
    expect(preview).toMatchObject({ draft: true, last_checked: entry.checked_on });
    expect(readFileSync(file, "utf8")).toEqual(before);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
