import followUp from "../docs/archive-follow-up.json" with { type: "json" };
import { reviewEvidence } from "../lib/review-evidence";
import sample from "./fixtures/fact-without-source/pass/example.com.json" with { type: "json" };
import { expect, it, vi } from "vitest";
import { captureDate } from "../lib/archive-check";
import { observeCitation } from "../lib/observe";
import type { Source, SiteRecord } from "../lib/schema";

const source: Source = {
  id: "policy", kind: "other", accessed_on: "2025-01-01",
  url: "https://example.com/policy#terms", archive_note: null,
  archive_url: "https://archive.example/copy",
};

it("checks exact paths and drops response locations and fragments", async () => {
  const resolve = vi.fn(async () => ["93.184.216.34"]);
  const probe = vi.fn(async () => ({ status: 302, location: "https://example.org/private" }));
  const result = await observeCitation(source, "source", resolve, probe);
  expect(result.https_head_status).toBe(302);
  expect(Object.keys(result).sort()).toEqual(["https_head_status", "observed_at", "signal"]);
  expect(probe).toHaveBeenCalledExactlyOnceWith("example.com", "93.184.216.34", "/policy");
  await observeCitation(source, "archive", resolve, probe);
  expect(probe).toHaveBeenLastCalledWith("archive.example", "93.184.216.34", "/copy");
});

it.each([
  { id: "rdap" }, { url: "https://rdap.example/domain/example.com" },
  { url: "http://example.com" }, { url: "https://example.com/?key=value" },
  { url: "https://user:pass@example.com" }, { url: "https://example.com:8443/" },
  { url: "https://127.0.0.1/" }, { url: "https://example.com//path" },
])("skips ineligible sources before DNS %#", async (change) => {
  const resolve = vi.fn(async () => []);
  expect((await observeCitation({ ...source, ...change }, "source", resolve)).signal).toBe("skipped");
  expect(resolve).not.toHaveBeenCalled();
});

it("rejects mixed address sets and never requests an unrecorded archive", async () => {
  const resolve = vi.fn(async () => ["93.184.216.34", "127.0.0.1"]);
  const probe = vi.fn(async () => ({ status: 200 }));
  expect((await observeCitation(source, "source", resolve, probe)).signal).toBe("no_public_ipv4");
  await observeCitation({ ...source, archive_url: null }, "archive", resolve, probe);
  expect(resolve).toHaveBeenCalledTimes(1);
  expect(probe).not.toHaveBeenCalled();
});

it("rejects invalid calendar dates and future archive metadata", () => {
  expect(captureDate("20240229010000")).toBe("2024-02-29");
  for (const value of ["20250229010000", "20250101240000", "99990101010000", "0000"]) {
    expect(captureDate(value)).toBeNull();
  }
});

it("matches the follow-up only to the original dated citation", () => {
  const hit = followUp.archives[0]!;
  const record = { ...(sample as SiteRecord), domain: hit.domain, sources: [{
    ...source, id: hit.id, url: hit.url, accessed_on: hit.accessed,
    archive_url: null, archive_note: "No copy linked.",
  }] };
  expect(reviewEvidence(record).candidates[0]).toMatchObject({
    timing: "before", checked: hit.checked,
    replay: "https://web.archive.org/web/" + hit.timestamp + "/" + hit.url,
  });
  record.sources[0]!.accessed_on = "2025-01-01";
  expect(reviewEvidence(record).candidates).toHaveLength(0);
});
