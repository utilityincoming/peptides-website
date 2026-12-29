import { expect, it, vi } from "vitest";
import { checkArchive } from "../lib/archive-check";
import type { Source } from "../lib/schema";

const url = "https://example.com/document.pdf";
const source: Source = {
  id: "policy", kind: "other", url: url + "#page=2", accessed_on: "2025-01-10",
  archive_url: null, archive_note: "No separate capture made.",
};
const timestamp = "20250109123456";
const replay = "https://web.archive.org/web/" + timestamp + "/" + url;
const hit = { status: "200", available: true, timestamp, url: replay };
const answer = (data: unknown) => vi.fn(async () => Response.json(data));

it("requests only availability metadata and returns a candidate for an exact capture", async () => {
  const fetcher = answer({ url, archived_snapshots: { closest: { ...hit, url: replay.replace("https:", "http:") } } });
  const before = JSON.stringify(source);
  expect(await checkArchive(source, fetcher)).toEqual({ state: "candidate", timestamp, replay });
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(fetcher).toHaveBeenCalledWith(
    new URL("https://archive.org/wayback/available?url=" + encodeURIComponent(url) + "&timestamp=20250110"),
    expect.objectContaining({ redirect: "error" }),
  );
  expect(JSON.stringify(source)).toBe(before);
});

it.each([
  { status: "301" }, { available: false }, { url: replay + "/different" },
  { url: replay.replace("web.archive.org", "example.org") },
  { url: replay.replace(timestamp, "*") }, { timestamp: "20250110123456" },
  { timestamp: "20250230123456", url: replay.replace(timestamp, "20250230123456") },
  { timestamp: "29990101123456", url: replay.replace(timestamp, "29990101123456") },
])("rejects a mismatched or malformed capture %j", async (change) => {
  const fetcher = answer({ url, archived_snapshots: { closest: { ...hit, ...change } } });
  expect(await checkArchive(source, fetcher)).toEqual({ state: "unverified" });
});

it("distinguishes an empty response from failed or unrelated lookups", async () => {
  expect(await checkArchive(source, answer({ url, archived_snapshots: {} }))).toEqual({ state: "empty" });
  expect(await checkArchive(source, answer({ url: "https://example.org/", archived_snapshots: {} }))).toEqual({ state: "unverified" });
  expect(await checkArchive(source, async () => new Response(null, { status: 429 }))).toEqual({ state: "rate-limited" });
  expect(await checkArchive(source, async () => { throw new Error("offline"); })).toEqual({ state: "unverified" });
  expect(await checkArchive(source, async () => new Response("not JSON"))).toEqual({ state: "unverified" });
});

it("does not send credentials or query strings", async () => {
  const fetcher = answer({});
  for (const input of [url + "?key=value", "https://user:password@example.com/"]) {
    expect(await checkArchive({ ...source, url: input }, fetcher)).toEqual({ state: "skipped" });
  }
  expect(fetcher).not.toHaveBeenCalled();
});
