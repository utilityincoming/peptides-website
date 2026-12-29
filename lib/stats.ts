import { makeDataset } from "./dataset";
import { DISCLOSURE_FIELDS, statusSchema, type SiteRecord } from "./schema";

export function datasetStats(records: readonly SiteRecord[]) {
  const { records: published, count } = makeDataset(records);
  return {
    count,
    statuses: statusSchema.options.map((status) => ({
      status,
      total: published.filter((record) => record.status === status).length,
    })),
    disclosures: DISCLOSURE_FIELDS.map((field) => {
      const found = published.filter((record) => record.disclosures[field].result === "found").length;
      return { field, found, percent: count ? Math.round(1000 * found / count) / 10 : null };
    }),
  };
}
