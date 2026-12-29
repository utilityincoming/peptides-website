import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { getRecords } from "../lib/records";
import { makeDataset } from "../lib/dataset";
import { SITE_URL } from "../lib/site";

async function freePort(): Promise<number> {
  const listener = createServer();
  await new Promise<void>((resolve, reject) => {
    listener.once("error", reject);
    listener.listen(0, "127.0.0.1", resolve);
  });
  const address = listener.address();
  assert(address && typeof address !== "string");
  await new Promise<void>((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()));
  return address.port;
}

function checkMetadata(html: string) {
  for (const property of ["title", "description", "url", "type"]) {
    assert(html.includes(`property="og:${property}"`), `Missing og:${property}`);
  }
}

function checkCitations(html: string, sourceCount: number) {
  const ids = [...html.matchAll(/\bid="((?:source|cite)-[^"]+)"/g)].map((m) => m[1]!);
  const unique = new Set(ids);
  assert.equal(unique.size, ids.length, "Duplicate source or citation target");
  for (let i = 1; i <= sourceCount; i++) assert(unique.has("source-" + i), "Missing source entry");
  const links = new Set([...html.matchAll(/href="#((?:source|cite)-[^"]+)"/g)].map((m) => m[1]!));
  for (const target of links) assert(unique.has(target), "Missing reference target: " + target);
  for (const id of ids.filter((value) => value.startsWith("cite-"))) {
    assert(links.has(id), "Missing return link: " + id);
    assert(links.has("source-" + id.split("-").at(-1)), "Missing source link: " + id);
  }
  if (sourceCount) assert(ids.some((id) => id.startsWith("cite-")), "Missing citations");
}

async function main() {
  const records = getRecords(undefined, true);
  const published = records.filter((r) => !r.draft);
  const drafts = records.filter((r) => r.draft);
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, [path.join(process.cwd(), "node_modules/next/dist/bin/next"), "start", "-H", "127.0.0.1", "-p", String(port)], {
    env: { ...process.env, NODE_ENV: "production", NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "inherit", "inherit"],
  });
  let startupError: Error | undefined;
  child.on("error", (error) => { startupError = error; });
  const request = (route: string) => fetch(base + route, { redirect: "manual", signal: AbortSignal.timeout(8000) });
  try {
    let ready = false;
    for (let i = 0; i < 60; i++) {
      if (startupError) throw startupError;
      assert(child.exitCode === null, "Production server exited early");
      try {
        const res = await request("/");
        if (res.ok) { await res.text(); ready = true; break; }
        await res.body?.cancel();
      } catch { /* server is still starting */ }
      await delay(500);
    }
    assert(ready, "Production server did not become ready");

    const home = await request("/");
    assert.equal(home.status, 200);
    assert.equal(home.headers.get("referrer-policy"), "same-origin");
    assert.equal(home.headers.get("x-dns-prefetch-control"), "off");
    const html = await home.text();
    checkMetadata(html);
    const json = html.match(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/s)?.[1];
    assert(json, "Missing dataset metadata");
    const structured = JSON.parse(json);
    assert.equal(structured["@type"], "Dataset");
    assert.equal(structured.distribution.contentUrl, SITE_URL + "/dataset.json");
    assert.equal(html.includes("<progress"), published.length < 25);
    const recordPaths = new Set([...html.matchAll(/href="(\/site\/[^"]+)"/g)].map((m) => m[1]!));
    assert.deepEqual([...recordPaths].sort(), published.map((r) => `/site/${r.domain}`).sort(), "Homepage record links differ from published set");

    const dataset = await request("/dataset.json");
    assert.equal(dataset.status, 200);
    assert.equal(dataset.headers.get("x-robots-tag"), "noindex");
    assert.deepEqual(await dataset.json(), makeDataset(records), "Dataset differs from published records");

    const sitemap = await request("/sitemap.xml");
    assert.equal(sitemap.status, 200);
    const xml = await sitemap.text();
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);
    assert.deepEqual(urls.filter((u) => u.startsWith(SITE_URL + "/site/")).sort(),
      published.map((r) => `${SITE_URL}/site/${r.domain}`).sort(), "Sitemap record URLs differ from published set");

    for (const record of records) {
      const res = await request(`/site/${record.domain}`);
      assert.equal(res.status, record.draft ? 404 : 200, `Unexpected route status for ${record.domain}`);
      const body = await res.text();
      if (!record.draft) {
        checkMetadata(body);
        checkCitations(body, record.sources.length);
      }
      if (!record.draft) assert(body.includes(record.domain), "Published record page is missing its domain");
    }
    for (const route of ["/methodology", "/corrections", "/robots.txt"]) {
      const res = await request(route);
      assert.equal(res.status, 200, `${route} must exist`);
      const body = await res.text();
      if (route !== "/robots.txt") checkMetadata(body);
      if (route === "/robots.txt" && process.env.SITE_PUBLIC !== "true") assert(/Disallow:\s*\//i.test(body), "Default robots policy must disallow crawling");
    }
    console.log(`Publication smoke passed: ${published.length} published, ${drafts.length} draft routes excluded; homepage, sitemap, dataset and privacy headers checked.`);
  } finally {
    child.kill();
  }
}

main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : "Publication smoke failed"); process.exitCode = 1; });
