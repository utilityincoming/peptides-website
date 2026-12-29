import { getRecords } from "./records";
import type { SiteRecord } from "./schema";

export const DATASET_SCHEMA_VERSION = 1;

/** A deterministic snapshot of the published register, even on the dev server. */
export function makeDataset(records: readonly SiteRecord[]) {
  const published = records.filter((record) => !record.draft).sort((a, b) => a.domain.localeCompare(b.domain, "en"));
  return {
    schema_version: DATASET_SCHEMA_VERSION,
    count: published.length,
    records: published,
  };
}

export function publishedDataset(directory?: string) {
  return makeDataset(getRecords(directory, false));
}

/** Keep the guide's UTF-8 byte count and the attachment identical. */
export function serializeDataset(dataset: ReturnType<typeof makeDataset>) {
  return JSON.stringify(dataset, null, 2) + "\n";
}
