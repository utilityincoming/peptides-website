import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import robots from "../app/robots";
import { isListedHost } from "../lib/links";
import { getRecords } from "../lib/records";
import type { SiteRecord } from "../lib/schema";
import { normalizeQuery } from "../lib/search";
import { pageMetadata } from "../lib/site";

const published = JSON.parse(
  readFileSync(path.join(import.meta.dirname, "fixtures/redirect-target/pass/example.com.json"), "utf8"),
) as SiteRecord;

describe("getRecords", () => {
  let directory: string;
  beforeAll(() => {
    directory = mkdtempSync(path.join(tmpdir(), "records-"));
    writeFileSync(path.join(directory, "example.com.json"), JSON.stringify(published));
    writeFileSync(
      path.join(directory, "example.net.json"),
      JSON.stringify({ ...published, domain: "example.net", draft: true }),
    );
  });
  afterAll(() => rmSync(directory, { recursive: true }));
  afterEach(() => vi.unstubAllEnvs());

  const domains = () => getRecords(directory).map((record) => record.domain);

  it("shows drafts on the dev server only", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(domains()).toEqual(["example.com", "example.net"]);
    vi.stubEnv("NODE_ENV", "production");
    expect(domains()).toEqual(["example.com"]);
  });
});

describe("SITE_PUBLIC", () => {
  afterEach(() => vi.unstubAllEnvs());
  const page = { title: "Title", description: "Description", path: "/" };

  it.each([undefined, "", "false", "1", "TRUE"])("keeps search engines out when it is %s", (value) => {
    vi.stubEnv("SITE_PUBLIC", value);
    expect(pageMetadata(page).robots).toEqual({ index: false, follow: false });
    expect(robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
  });

  it("lets them in when it is true", () => {
    vi.stubEnv("SITE_PUBLIC", "true");
    expect(pageMetadata(page).robots).toEqual({ index: true, follow: true });
    expect(robots().rules).toEqual({ userAgent: "*", allow: "/" });
  });
});

it.each([
  ["https://example.com/", true],
  ["https://shop.example.com/about", true],
  ["https://example.org/", true],
  ["https://notexample.com/", false],
  ["https://web.archive.org/web/2026/https://example.com/", false],
])("isListedHost(%s) is %s", (url, expected) => {
  expect(isListedHost(url, published)).toBe(expected);
});

it.each([
  [" Example.com ", "example.com"],
  ["https://www.example.com/shop?x=1", "example.com"],
  ["example.com:443", "example.com"],
  ["exam", "exam"],
])("normalizeQuery(%j) is %j", (input, expected) => {
  expect(normalizeQuery(input)).toBe(expected);
});

it("uses the canonical page for Open Graph without enabling draft indexing", () => {
  const page = { title: "Record", description: "Dated sources", path: "/site/example.com", draft: true };
  const metadata = pageMetadata(page);
  expect(metadata.openGraph).toMatchObject({
    title: page.title, description: page.description, url: "https://peptides.website/site/example.com",
  });
  expect(metadata.robots).toEqual({ index: false, follow: false });
});
