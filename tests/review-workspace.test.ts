import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import snapshot from "../docs/review-evidence.json" with { type: "json" };
import { reviewEvidence } from "../lib/review-evidence";
import { getRecords } from "../lib/records";
import { renderWorkspace } from "../lib/review-workspace";
import type { SiteRecord } from "../lib/schema";

function draft(): SiteRecord {
  const file = path.join(import.meta.dirname, "fixtures/history-order/pass/example.com.json");
  return { ...JSON.parse(readFileSync(file, "utf8")), draft: true };
}

it("filters before rendering and keeps listed URLs plain across the whole register", () => {
  const r = draft();
  const published = JSON.parse(readFileSync(path.join(import.meta.dirname, "fixtures/history-order/pass/example.com.json"), "utf8")) as SiteRecord;
  published.domain = "rdap.example";
  expect(renderWorkspace([published])).toBeNull();
  expect(renderWorkspace([r, published], published.domain)).toBeNull();
  const html = renderWorkspace([r, published], r.domain)!;
  expect(html).toContain("Not found on the pages checked as of 2026-01-10");
  expect(html).toContain("Not checked");
  expect(html).not.toContain('href="https://example.com/');
  expect(html).not.toContain('href="https://rdap.example/');
  expect(html).toContain("Recorded archive copy");
  expect(html).toContain("Registry responses are not archived.");
  expect(html).toContain("https://web.archive.org/web/*/https://example.com/");
});

it("escapes record text and keeps references separate for each draft", () => {
  const first = draft();
  first.last_checked = null;
  first.sources[0]!.archive_note = "<script>alert(1)</script>";
  const second = { ...draft(), domain: "example.net" };
  const before = JSON.stringify(first);
  const html = renderWorkspace([first, second])!;
  expect(html).toContain("&lt;script&gt;");
  expect(html).not.toMatch(/<(script|iframe|form|img)\b/i);
  expect(html).toContain("is required in a published record");
  expect(html).toContain('href="https://rdap.example/domain/example.com"');
  for (const r of [first, second]) {
    expect(html).toContain(`href="#${r.domain}-source-1"`);
    expect(html).toContain(`id="${r.domain}-source-1"`);
  }
  expect(JSON.stringify(first)).toBe(before);
});

it("generates a temporary workspace from the current validated drafts", () => {
  const records = getRecords(undefined, true);
  const drafts = records.filter((record) => record.draft);
  if (!drafts.length) {
    expect(renderWorkspace(records)).toBeNull();
    return;
  }
  const dir = mkdtempSync(path.join(tmpdir(), "workspace-test-"));
  try {
    const output = execFileSync(process.execPath, ["--import", "tsx", "scripts/review-workspace.ts"], {
      encoding: "utf8", env: { ...process.env, TMPDIR: dir, TMP: dir, TEMP: dir },
    });
    const file = fileURLToPath(output.trim().split("\n").at(-1)!);
    expect(path.dirname(path.dirname(file))).toBe(dir);
    const html = readFileSync(file, "utf8");
    const current = drafts.map(reviewEvidence);
    expect(html).toContain("Archive candidates: " + current.flatMap((e) => e.candidates).length);
    expect(html).toContain("FDA reviews: " + current.flatMap((e) => e.letters).length);
    expect(html).toContain("Unchecked disclosures: " + current.flatMap((e) => e.review.disclosures_not_checked).length);
    expect(html).toContain("Missing registry dates: " + drafts.filter((r) => !r.registered_on).length);
    expect(html.match(/<details\b/g)?.length).toBe(drafts.length);
    for (const record of records) {
      expect(html.includes(`<summary><code>${record.domain}</code>`)).toBe(record.draft);
    }
    for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) {
      expect(html.includes(`id="${target}"`)).toBe(true);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it("keeps the local snapshot traceable to the dated reports", () => {
  const report = (name: string) => readFileSync(path.join(import.meta.dirname, "../docs", name), "utf8");
  const archives = report("ARCHIVE-REVIEW.md").split("\n").filter((line) => line.startsWith("| `") && line.includes(" UTC"));
  const letters = report("FDA-FOLLOW-UP.md").split("\n").filter((line) => /^\| 20/.test(line));
  expect(snapshot.archives).toHaveLength(archives.length);
  expect(snapshot.fda.letters).toHaveLength(letters.length);
  for (const item of snapshot.archives) {
    const row = archives.find((line) => line.includes("`" + item.domain + "`") && line.includes("[" + item.id + "]"));
    expect(row).toContain(item.accessed + " | " + item.checked);
    expect(row).toContain(item.timestamp + " UTC");
    if (item.id !== "rdap") expect(row).toContain("/web/" + item.timestamp + "/" + item.url.split("#")[0]);
  }
  for (const item of snapshot.fda.letters) {
    const row = letters.find((line) => line.includes(item.url));
    for (const value of [item.issued, item.posted, item.caseId, item.recipient, item.domain, item.index]) {
      expect(row).toContain(value);
    }
  }
});

it("shows only evidence matching the selected draft and current citations", () => {
  const item = snapshot.fda.letters[0]!;
  const r = draft();
  r.domain = item.domain;
  r.sources = [{ ...r.sources[0]!, id: "letter", kind: "regulator", url: item.url, archive_url: null }];
  r.public_actions = [{ type: "Warning letter", issuer: "U.S. Food and Drug Administration",
    title: item.recipient + " — MARCS-CMS " + item.caseId, date: item.issued, source_ids: ["letter"] }];
  const html = renderWorkspace([r, draft()], r.domain)!;
  expect(html).toContain("FDA reviews: 1");
  expect(html).toContain(item.index.replaceAll("&", "&amp;"));
  expect(html).not.toContain("<summary><code>example.com");
  r.public_actions[0]!.date = "2020-01-01";
  expect(reviewEvidence(r).letters).toHaveLength(0);
  r.public_actions[0]!.date = item.issued;
  r.sources[0]!.url = "https://example.org/changed";
  expect(reviewEvidence(r).letters).toHaveLength(0);
});

it("suppresses replaced sources, changed dates and already recorded captures", () => {
  const hit = snapshot.archives.find((a) => a.id !== "rdap")!;
  const r = draft();
  r.domain = hit.domain;
  const s = { ...r.sources[0]!, id: hit.id, url: hit.url, accessed_on: hit.accessed, archive_url: null as string | null };
  r.sources = [s];
  expect(reviewEvidence(r).candidates[0]?.replay).toContain(hit.timestamp);
  s.accessed_on = "2020-01-01";
  expect(reviewEvidence(r).candidates).toHaveLength(0);
  s.accessed_on = hit.accessed;
  s.url = "https://example.org/replacement";
  expect(reviewEvidence(r).candidates).toHaveLength(0);
  s.url = hit.url;
  s.archive_url = "https://example.org/archive";
  expect(reviewEvidence(r).candidates).toHaveLength(0);
});

it("keeps registry candidates metadata-only and provides offline task filters", () => {
  const hit = snapshot.archives.find((a) => a.id === "rdap")!;
  const r = draft();
  r.domain = hit.domain;
  r.sources = [{ ...r.sources[1]!, id: hit.id, url: hit.url, accessed_on: hit.accessed }];
  const html = renderWorkspace([r])!;
  expect(html).toContain("Registry metadata only");
  expect(html).not.toContain("web.archive.org/");
  expect(html).toContain("Filter by task");
  expect(html).not.toContain("<script");
});
