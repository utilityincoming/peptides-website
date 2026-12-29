import { SITE_URL } from "./site";

/** Read server-rendered Next HTML. Never follow a URL supplied by the page. */
export function auditPublicLinks(pages: ReadonlyMap<string, string>, files: readonly string[]) {
  const ids = new Map<string, Set<string>>();
  const links: { from: string; url: URL }[] = [];
  const issues: string[] = [];
  for (const [from, html] of pages) {
    const targets = new Set<string>();
    ids.set(from, targets);
    // Ignore inline script payloads, comments and style text.
    const markup = html.replace(/<!--[^]*?-->|<(script|style)\b[^>]*>[^]*?<\/\1>/gi, "");
    for (const [tag] of markup.matchAll(/<[a-z][^>]*>/gi)) {
      const id = tag.match(/\sid=["']([^"']+)["']/i)?.[1];
      if (id) {
        if (targets.has(id)) issues.push(from + " duplicate ID");
        targets.add(id);
      }
      if (!/^<a\s/i.test(tag)) continue;
      const href = tag.match(/\shref=["']([^"']*)["']/i)?.[1];
      if (href === undefined) continue;
      const url = URL.parse(href.replaceAll("&amp;", "&"), SITE_URL + from);
      if (!url || !["https:", "http:"].includes(url.protocol) || url.username || url.password) {
        issues.push(from + " invalid link");
      } else if (url.origin === SITE_URL) {
        links.push({ from, url });
      } else if (url.hostname === new URL(SITE_URL).hostname) {
        issues.push(from + " unexpected scheme or port");
      }
    }
  }
  for (const { from, url } of links) {
    const targets = ids.get(url.pathname);
    if (!targets && !files.includes(url.pathname)) {
      issues.push(from + " unknown internal path");
    } else if (url.hash) {
      try {
        if (!targets?.has(decodeURIComponent(url.hash.slice(1)))) issues.push(from + " missing fragment on " + url.pathname);
      } catch {
        issues.push(from + " malformed fragment");
      }
    }
  }
  return { checked: links.length, issues };
}
