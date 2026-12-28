import type { SiteRecord } from "./schema";

/**
 * Listed sites are shown as plain text, never linked. That includes sources
 * hosted on the listed site, its redirect target or a similarly named site.
 */
export function isListedHost(url: string, record: SiteRecord): boolean {
  const host = new URL(url).hostname;
  return [record.domain, record.redirects_to, ...record.similar_names.map((entry) => entry.domain)].some(
    (domain) => domain !== null && (host === domain || host.endsWith(`.${domain}`)),
  );
}
