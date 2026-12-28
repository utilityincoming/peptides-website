import path from "node:path";
import type { SiteRecord } from "./schema";
import { formatIssue, loadDirectory } from "./validate";

export const RECORDS_DIRECTORY = path.join(process.cwd(), "data", "sites");

/**
 * The records a page may show. Drafts are included only by the dev server, so
 * any other environment leaves them out. Every page, the search and the sitemap
 * must read records through this function.
 */
export function getRecords(
  directory: string = RECORDS_DIRECTORY,
  includeDrafts: boolean = process.env.NODE_ENV === "development",
): SiteRecord[] {
  const { records, issues } = loadDirectory(directory);
  if (issues.length > 0) throw new Error(`Invalid records:\n${issues.map(formatIssue).join("\n")}`);
  return records.filter((record) => includeDrafts || !record.draft);
}

export function getRecord(domain: string): SiteRecord | undefined {
  return getRecords().find((record) => record.domain === domain);
}
