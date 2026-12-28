import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { makeDataset, publishedDataset } from "../lib/dataset";
import { isPublicIPv4, observeDomain, redirectHost } from "../lib/observe";
import type { SiteRecord } from "../lib/schema";

const record = JSON.parse(readFileSync(path.join(import.meta.dirname, "fixtures/redirect-target/pass/example.com.json"), "utf8")) as SiteRecord;

describe("dataset", () => {
  it("is deterministic and omits drafts even if supplied", () => {
    const draft = { ...record, domain: "draft.example.com", draft: true };
    const other = { ...record, domain: "zzz.example.com" };
    expect(makeDataset([other, draft, record])).toEqual({ schema_version: 1, count: 2, records: [record, other] });
    expect(makeDataset([draft]).count).toBe(0);
  });

  it("loads only published records regardless of dev environment", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "dataset-"));
    try {
      writeFileSync(path.join(directory, "example.com.json"), JSON.stringify(record));
      writeFileSync(path.join(directory, "draft.example.com.json"), JSON.stringify({ ...record, domain: "draft.example.com", draft: true }));
      vi.stubEnv("NODE_ENV", "development");
      expect(publishedDataset(directory).records.map((r) => r.domain)).toEqual(["example.com"]);
    } finally {
      vi.unstubAllEnvs();
      rmSync(directory, { recursive: true });
    }
  });
});

describe("transport observation", () => {
  it.each(["127.0.0.1", "10.2.3.4", "169.254.169.254", "100.64.0.1", "172.16.0.1", "192.168.1.1", "198.18.0.1", "192.0.2.1", "::1", "203.0.113.1", "240.1.2.3"])("rejects %s", (ip) => {
    expect(isPublicIPv4(ip)).toBe(false);
  });

  it("uses a checked public IP and reports only a hostname from redirects", async () => {
    const probe = vi.fn(async () => ({ status: 302, location: "https://example.net/private?token=example#fragment" }));
    const result = await observeDomain("example.com", async () => ["8.8.8.8"], probe);
    expect(probe).toHaveBeenCalledExactlyOnceWith("example.com", "8.8.8.8");
    expect(result).toMatchObject({ signal: "http_response", https_head_status: 302, redirect_host: "example.net" });
    expect(JSON.stringify(result)).not.toContain("token");
  });

  it("does not contact private or mixed answers", async () => {
    const probe = vi.fn();
    const result = await observeDomain("example.com", async () => ["8.8.8.8", "127.0.0.1"], probe);
    expect(result.signal).toBe("no_public_ipv4");
    expect(probe).not.toHaveBeenCalled();
  });

  it("reports failures without classifying a site as offline", async () => {
    const result = await observeDomain("example.com", async () => ["8.8.8.8"], async () => { throw Error("private detail"); });
    expect(result).toMatchObject({ signal: "network_error", https_head_status: null, redirect_host: null });
    expect(JSON.stringify(result)).not.toContain("private detail");
  });

  it("ignores credentials, unsupported schemes and addresses", () => {
    expect(redirectHost("example.com", "https://user:password@example.net/")).toBeNull();
    expect(redirectHost("example.com", "ftp://example.net/")).toBeNull();
    expect(redirectHost("example.com", "http://127.0.0.1/")).toBeNull();
    expect(redirectHost("example.com", "/moved")).toBe("example.com");
  });
});
