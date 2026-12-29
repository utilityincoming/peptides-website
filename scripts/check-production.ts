import { publicBoundary } from "../lib/public-boundary";
import { isDeepStrictEqual } from "node:util";
import { getRecords } from "../lib/records";
import { makeDataset } from "../lib/dataset";
import { datasetSchema } from "../lib/dataset-schema";
import { auditPublicLinks } from "../lib/public-links";
import { isSitePublic, SITE_URL } from "../lib/site";

const records = getRecords(undefined, true);
const dataset = makeDataset(records);
const boundaryIssues = publicBoundary(records);
const routes = ["/", "/methodology", "/corrections", "/dataset",
  ...dataset.records.map((r) => "/site/" + r.domain)];
const downloads = ["/dataset.json", "/dataset.schema.json"];
const pages = new Map<string, string>();
const problems: string[] = [];

// Only known first-party paths from the checkout. No discovery requests or redirects.
async function check(path: string, inspect: (body: string, headers: Headers) => void) {
  let response: Response;
  try {
    response = await fetch(SITE_URL + path, { redirect: "manual", signal: AbortSignal.timeout(15000) });
    if (response.status !== 200) {
      problems.push(path + " HTTP " + response.status);
      await response.body?.cancel();
      return;
    }
    const body = await response.text();
    try {
      for (const issue of boundaryIssues(path, body)) problems.push(path + " " + issue);
      inspect(body, response.headers);
    } catch {
      problems.push(path + " unreadable response");
    }
  } catch {
    problems.push(path + " request failed or timed out");
  }
}

async function main() {
  for (const path of routes) {
    await check(path, (html, headers) => {
      if (!headers.get("content-type")?.startsWith("text/html")) problems.push(path + " expected HTML");
      if (headers.get("referrer-policy") !== "same-origin" || headers.get("x-dns-prefetch-control") !== "off") {
        problems.push(path + " privacy header mismatch");
      }
      const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
      if (!canonical || new URL(canonical).href !== SITE_URL + path) problems.push(path + " canonical mismatch");
      const directives = html.match(/<meta name="robots" content="([^"]+)"/)?.[1]?.split(/,\s*/);
      if (!directives?.includes(isSitePublic() ? "index" : "noindex")) problems.push(path + " indexing mismatch");
      pages.set(path, html);
    });
  }
  await check("/dataset.json", (body, headers) => {
    if (!isDeepStrictEqual(JSON.parse(body), dataset)) problems.push("Dataset differs from published checkout");
    if (headers.get("x-robots-tag") !== "noindex" || !headers.get("content-disposition")?.startsWith("attachment")) {
      problems.push("Dataset download header mismatch");
    }
  });
  await check("/dataset.schema.json", (body, headers) => {
    if (!isDeepStrictEqual(JSON.parse(body), JSON.parse(JSON.stringify(datasetSchema())))) problems.push("Schema mismatch");
    if (headers.get("x-robots-tag") !== "noindex") problems.push("Schema indexing mismatch");
  });
  await check("/sitemap.xml", (xml) => {
    const urls = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]);
    if (!isDeepStrictEqual(urls.sort(), routes.map((path) => SITE_URL + path).sort())) problems.push("Sitemap mismatch");
  });
  await check("/robots.txt", (body) => {
    const expected = isSitePublic() ? ["User-Agent: *", "Allow: /", "Sitemap: " + SITE_URL + "/sitemap.xml"]
      : ["User-Agent: *", "Disallow: /"];
    if (!isDeepStrictEqual(body.trim().split(/\r?\n/).filter(Boolean), expected)) problems.push("Robots policy mismatch");
  });
  const audit = auditPublicLinks(pages, downloads);
  if (pages.size === routes.length) problems.push(...audit.issues);
  console.log(JSON.stringify({
    checked_at: new Date().toISOString(), origin: SITE_URL, pages: pages.size,
    expected_pages: routes.length, internal_links: pages.size === routes.length ? audit.checked : null,
    issues: problems.length,
  }));
  for (const problem of new Set(problems)) console.error(problem);
  if (problems.length) process.exitCode = 1;
}

main().catch(() => { console.error("Production check incomplete"); process.exitCode = 1; });
