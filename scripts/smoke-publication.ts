import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { auditPublicLinks } from "../lib/public-links";
import { getRecords } from "../lib/records";
import { isListedHost } from "../lib/links";
import type { SiteRecord } from "../lib/schema";
import { datasetSchema } from "../lib/dataset-schema";
import { makeDataset } from "../lib/dataset";
import { isSitePublic, REPO_URL, SITE_URL } from "../lib/site";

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

async function checkPng(response: Response, width: number, height: number) {
  assert.equal(response.status, 200, response.url);
  assert.match(response.headers.get("content-type") ?? "", /^image\/png/);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(bytes.readUInt32BE(16), width);
  assert.equal(bytes.readUInt32BE(20), height);
}

function checkMetadata(html: string, path: string) {
  const expected = new URL(path, SITE_URL).href;
  const tags = html.match(/<(?:link|meta)\b[^>]*>/g) ?? [];
  function single(selector: string, attribute: string) {
    const matches = tags.filter((tag) => tag.includes(selector));
    assert.equal(matches.length, 1, path + " needs exactly one " + selector);
    const value = matches[0]!.match(new RegExp(attribute + '="([^"]+)"'))?.[1];
    assert(value, path + " missing " + attribute + " for " + selector);
    return value;
  }
  // Next can serialize the site root without its trailing slash. Require absolute URLs.
  assert.equal(new URL(single('rel="canonical"', "href")).href, expected, path + " canonical");
  assert.equal(new URL(single('property="og:url"', "content")).href, expected, path + " Open Graph URL");
  for (const property of ["title", "description", "type", "image"]) {
    single('property="og:' + property + '"', "content");
  }
  single('name="description"', "content");
  const directives = single('name="robots"', "content").split(/,\s*/).sort();
  assert.deepEqual(directives, isSitePublic() ? ["follow", "index"] : ["nofollow", "noindex"], path + " robots");
}

function structuredData(html: string, type: string) {
  const blocks = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)];
  assert.equal(blocks.length, 1, "Expected one JSON-LD block for " + type);
  const entity = JSON.parse(blocks[0]![1]!);
  assert.equal(entity["@context"], "https://schema.org");
  assert.equal(entity["@type"], type);
  return entity;
}

function checkHistory(html: string, record: SiteRecord) {
  const entries = [...html.matchAll(/<li id="(entry-[^"]+)"[^>]*>(.*?)<\/li>/gs)];
  assert.equal(entries.length, record.history.length, "History entry count");
  const anchors = new Set<string>();
  for (const [i, entry] of record.history.entries()) {
    const [, id, body] = entries[i]!;
    assert(id && body && !anchors.has(id), "History links must be distinct");
    anchors.add(id);
    assert(id.startsWith("entry-" + entry.date + "-"), "History order differs from record");
    assert(body.includes(`href="#${id}"`) && body.includes(`>${entry.date}</time>`), "Missing dated entry link");
    for (const source of entry.source_ids) {
      const number = record.sources.findIndex((s) => s.id === source) + 1;
      assert(body.includes(`id="cite-history-${i}-${number}"`), "Wrong history citation");
    }
  }
  const latest = entries.at(-1)?.[1];
  if (latest) assert(html.includes(`href="#${latest}">Latest history entry</a>`));
  else assert(!html.includes("Latest history entry</a>"));
}

function checkCitations(html: string, record: SiteRecord) {
  const sourceCount = record.sources.length;
  for (const [i, source] of record.sources.entries()) {
    const number = i + 1;
    const entry = html.split(`id="source-${number}"`)[1]?.split("</li>")[0];
    assert(entry, "Missing source details");
    assert(entry.includes(`dateTime="${source.accessed_on}"`) || entry.includes(`datetime="${source.accessed_on}"`));
    if (source.archive_url || source.archive_note) {
      assert(html.includes(`href="#archive-${number}"`), "Missing archive shortcut");
      assert(entry.includes(`id="archive-${number}"`), "Archive target belongs to another source");
    }
    if (source.archive_note) assert(entry.includes("Archive note"));
    for (const url of [source.url, source.archive_url]) {
      if (!url) continue;
      const encoded = url.replaceAll("&", "&amp;").replaceAll('"', "&quot;")
        .replaceAll("'", "&#x27;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
      assert.equal(entry.includes(`href="${encoded}"`), !isListedHost(url, record), "Incorrect source link treatment");
    }
  }
  const ids = [...html.matchAll(/\bid="((?:source|cite)-[^"]+)"/g)].map((m) => m[1]!);
  const unique = new Set(ids);
  assert.equal(unique.size, ids.length, "Duplicate source or citation target");
  for (let i = 1; i <= sourceCount; i++) assert(unique.has("source-" + i), "Missing source entry");
  const links = new Set([...html.matchAll(/href="#((?:source|cite)-[^"]+)"/g)].map((m) => m[1]!));
  for (const target of links) assert(unique.has(target), "Missing reference target: " + target);
  for (const id of ids.filter((value) => value.startsWith("cite-"))) {
    assert(links.has(id), "Missing return link: " + id);
    const number = id.split("-").at(-1);
    const citation = html.split(`id="${id}"`)[1]?.split(">")[0];
    assert(citation?.includes(`href="#source-${number}"`), "Incorrect source link: " + id);
    assert(citation?.includes(`aria-label="Source ${number} for `), "Citation lacks field context");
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
    const pages = new Map([["/", html]]);
    checkMetadata(html, "/");
    assert.match(html, /property="og:image" content="https:\/\/peptides\.website\/opengraph-image/);
    await checkPng(await request("/opengraph-image"), 1200, 630);
    await checkPng(await request("/apple-icon"), 180, 180);
    const icon = await request("/icon.svg");
    assert.equal(icon.status, 200);
    assert.match(icon.headers.get("content-type") ?? "", /^image\/svg\+xml/);
    const structured = structuredData(html, "Dataset");
    assert.equal(structured["@id"], SITE_URL + "/dataset#register");
    assert.equal(structured.url, SITE_URL + "/dataset");
    assert.equal(structured.distribution["@type"], "DataDownload");
    assert.equal(structured.distribution.encodingFormat, "application/json");
    assert.equal(structured.distribution.contentUrl, SITE_URL + "/dataset.json");
    assert(html.includes('href="/methodology#reading"'));
    assert.doesNotMatch(html, /<progress\b|hand-checked records|toward the first 25|\bof 25\b/i);
    for (const draft of drafts) assert(!html.includes(draft.domain), "Draft domain on homepage");
    assert(html.includes('id="records"') && html.includes('id="dataset-heading"'));
    const recordPaths = new Set([...html.matchAll(/href="(\/site\/[^"#]+)(?:#[^"]*)?"/g)].map((m) => m[1]!));
    assert.deepEqual([...recordPaths].sort(), published.map((r) => `/site/${r.domain}`).sort(), "Homepage record links differ from published set");

    const dataset = await request("/dataset.json");
    assert.equal(dataset.status, 200);
    assert.equal(dataset.headers.get("x-robots-tag"), "noindex");
    assert.equal(dataset.headers.get("content-disposition"), 'attachment; filename="peptides-website-records.json"');
    assert(dataset.headers.get("link")?.includes(SITE_URL + "/dataset.schema.json"));
    const raw = await dataset.text();
    assert.equal(raw, JSON.stringify(makeDataset(records), null, 2) + "\n", "Unexpected dataset bytes");
    const schema = await request("/dataset.schema.json");
    assert.equal(schema.status, 200);
    assert.equal(schema.headers.get("x-robots-tag"), "noindex");
    assert(schema.headers.get("content-type")?.startsWith("application/schema+json"));
    assert.deepEqual(await schema.json(), JSON.parse(JSON.stringify(datasetSchema())));
    assert(html.includes('href="/dataset"'));
    const guide = await request("/dataset");
    assert.equal(guide.status, 200);
    const guideHtml = await guide.text();
    pages.set("/dataset", guideHtml);
    checkMetadata(guideHtml, "/dataset");
    assert.deepEqual(structuredData(guideHtml, "Dataset"), structured);
    assert(guideHtml.includes('href="/dataset.json"'));
    assert(guideHtml.includes('href="/dataset.schema.json"'));
    assert(guideHtml.replaceAll("<!-- -->", "").includes(Buffer.byteLength(raw).toLocaleString("en-US") + " bytes"));
    for (const draft of drafts) assert(!guideHtml.includes(draft.domain), "Draft domain in guide");

    const sitemap = await request("/sitemap.xml");
    assert.equal(sitemap.status, 200);
    const xml = await sitemap.text();
    assert(xml.includes(`<loc>${SITE_URL}/dataset</loc>`));
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);
    const expected = ["/", "/dataset", "/methodology", "/corrections", ...published.map((r) => "/site/" + r.domain)];
    assert.deepEqual(urls.sort(), expected.map((path) => SITE_URL + path).sort(), "Unexpected sitemap URLs");

    for (const record of records) {
      const res = await request(`/site/${record.domain}`);
      assert.equal(res.status, record.draft ? 404 : 200, `Unexpected route status for ${record.domain}`);
      const body = await res.text();
      const share = await request("/share/" + record.domain);
      if (record.draft) {
        assert.equal(share.status, 404, "Draft sharing image is accessible");
        await share.body?.cancel();
      } else {
        await checkPng(share, 1200, 630);
        const card = SITE_URL + "/share/" + record.domain;
        assert(body.includes(`property="og:image" content="${card}"`), "Missing record Open Graph image");
        assert(body.includes(`name="twitter:image" content="${card}"`), "Missing record Twitter image");
        assert(body.includes(SITE_URL + "/site/" + record.domain), "Missing record URL");
        for (const section of ["sources", "history"]) {
          assert(html.includes(`href="/site/${record.domain}#${section}"`));
          assert(body.includes(`id="${section}"`));
        }
        assert(body.includes('href="/#records"'));
        assert(body.includes('href="/methodology#reading"'));
        assert(body.includes('href="/corrections"'));
        pages.set("/site/" + record.domain, body);
        checkMetadata(body, "/site/" + record.domain);
        const page = structuredData(body, "WebPage");
        assert.equal(page.url, SITE_URL + "/site/" + record.domain);
        assert.equal(page["@id"], page.url + "#record");
        assert.equal(page.relatedLink, structured.url);
        checkHistory(body, record);
        checkCitations(body, record);
      }
      if (!record.draft) assert(body.includes(record.domain), "Published record page is missing its domain");
    }
    for (const route of ["/methodology", "/corrections", "/robots.txt"]) {
      const res = await request(route);
      assert.equal(res.status, 200, `${route} must exist`);
      const body = await res.text();
      if (route !== "/robots.txt") {
        pages.set(route, body);
        checkMetadata(body, route);
        const sections = route === "/methodology"
          ? ["reading", "sources", "rules", "domain-dates", "scope", "corrections", "disclosure", "privacy"]
          : ["prepare", "correction", "proposal", "review"];
        for (const id of sections) {
          assert(body.includes(`href="#${id}"`), `Missing ${route} shortcut for ${id}`);
          assert.equal(body.split(`id="${id}"`).length, 2, `Expected one ${route} target for ${id}`);
        }
        assert(body.includes('href="/#records"'));
        if (route === "/corrections") {
          const notice = body.indexOf("GitHub issues are public");
          for (const template of ["correction.yml", "new-record.yml"]) {
            const link = body.indexOf(`href="${REPO_URL}/issues/new?template=${template}"`);
            assert(notice >= 0 && link > notice, "Expected privacy notice before " + template);
          }
        }
      }
      if (route === "/robots.txt") {
        const lines = body.trim().split(/\r?\n/).filter(Boolean).map((line) => line.replace(/^user-agent:/i, "User-Agent:"));
        assert.deepEqual(lines, isSitePublic()
          ? ["User-Agent: *", "Allow: /", "Sitemap: " + SITE_URL + "/sitemap.xml"]
          : ["User-Agent: *", "Disallow: /"]);
      }
    }
    for (const body of [...pages.values(), raw, xml]) {
      assert.doesNotMatch(body, /remaining_to_25|drafts_requiring_human_review|publication_validation_issues|review:queue/);
    }
    const audit = auditPublicLinks(pages, ["/dataset.json", "/dataset.schema.json"]);
    assert.deepEqual(audit.issues, []);
    console.log("Internal links checked", audit.checked);
    console.log(`Publication smoke passed: ${published.length} published, draft routes excluded; homepage, sitemap, dataset and privacy headers checked.`);
  } finally {
    child.kill();
  }
}

main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : "Publication smoke failed"); process.exitCode = 1; });
