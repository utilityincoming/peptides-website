import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { SiteRecord } from "../lib/schema";
import { datasetStats } from "../lib/stats";
import { selectRecords, summarize } from "../lib/summary";

const record = JSON.parse(
  readFileSync(path.join(import.meta.dirname, "fixtures/history-order/pass/example.com.json"), "utf8"),
) as SiteRecord;

const summary = (domain: string, edit: Partial<SiteRecord> = {}) => summarize({ ...record, domain, ...edit });

it("summarizes the newest history entry and each disclosure", () => {
  expect(summarize(record)).toMatchObject({
    latest_change: { date: "2025-01-01" },
    disclosures: { legal_entity: "found", address: "not_found", testing_lab: "not_checked" },
    checked_on: { address: "2026-01-10", testing_lab: null },
    affiliated: false,
    source_count: record.sources.length,
  });
});

describe("selectRecords", () => {
  const records = [
    summary("c.example", { registered_on: "2010-01-01", last_checked: "2026-01-01", status: "offline" }),
    summary("a.example", { registered_on: null, last_checked: null }),
    summary("b.example", { registered_on: "2020-01-01", last_checked: "2026-01-05" }),
  ];
  const domains = (options: Partial<Parameters<typeof selectRecords>[1]>) =>
    selectRecords(records, { input: "", status: "all", sort: "domain", ...options }).map((item) => item.domain[0]);

  it("sorts by facts, with missing dates last", () => {
    expect(domains({})).toEqual(["a", "b", "c"]);
    expect(domains({ sort: "registered" })).toEqual(["c", "b", "a"]);
    expect(domains({ sort: "checked" })).toEqual(["b", "c", "a"]);
  });

  it("combines search and status", () => {
    expect(domains({ status: "offline" })).toEqual(["c"]);
    expect(domains({ status: "offline", input: "a.example" })).toEqual([]);
    expect(domains({ input: "https://www.b.example/shop" })).toEqual(["b"]);
  });
});

it("counts published records only and keeps unchecked fields in the denominator", () => {
  const stats = datasetStats([
    record,
    { ...record, domain: "example.net", status: "offline",
      disclosures: { ...record.disclosures, legal_entity: record.disclosures.testing_lab } },
    { ...record, domain: "example.org", draft: true },
  ]);
  expect(stats.count).toBe(2);
  expect(stats.statuses).toMatchObject([
    { status: "live", total: 1 }, { status: "offline", total: 1 },
    { status: "redirected", total: 0 }, { status: "parked", total: 0 }, { status: "unknown", total: 0 },
  ]);
  expect(stats.disclosures).toContainEqual({ field: "legal_entity", found: 1, percent: 50 });
  expect(stats.disclosures).toContainEqual({ field: "address", found: 0, percent: 0 });
});

it("omits percentages when only drafts exist", () => {
  const stats = datasetStats([{ ...record, draft: true }]);
  expect(stats.count).toBe(0);
  expect(stats.disclosures.every((item) => item.percent === null)).toBe(true);
});
