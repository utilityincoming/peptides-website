import { afterEach, expect, it, vi } from "vitest";
import { isSitePublic, pageMetadata, SITE_URL } from "../lib/site";

afterEach(() => vi.unstubAllEnvs());

const example = { path: "/dataset", title: "Dataset", description: "Published records" };

it.each([
  [undefined, "production", false],
  ["TRUE", "production", false],
  ["1", "production", false],
  ["true", "preview", false],
  ["true", "development", false],
  ["true", "production", true],
  ["true", undefined, true],
] as const)("checks the indexing flag %s for deployment %s", (flag, deployment, expected) => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("SITE_PUBLIC", flag);
  vi.stubEnv("VERCEL_ENV", deployment);
  expect(isSitePublic()).toBe(expected);
  expect(pageMetadata(example).robots).toEqual({ index: expected, follow: expected });
  expect(pageMetadata({ ...example, draft: true }).robots).toEqual({ index: false, follow: false });
  vi.stubEnv("NODE_ENV", "development");
  expect(isSitePublic()).toBe(false);
});

it.each(["/", "/dataset", "/site/example.com"])("shares the canonical and Open Graph URL for %s", (path) => {
  const page = pageMetadata({ ...example, path });
  expect(page.alternates?.canonical).toBe(SITE_URL + path);
  expect(page.openGraph?.url).toBe(SITE_URL + path);
});

it.each(["//example.com/", "https://example.com/", "/dataset?x=1", "/dataset#format"])(
  "rejects noncanonical destination %s", (path) => {
    expect(() => pageMetadata({ ...example, path })).toThrow();
  },
);
