import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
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
