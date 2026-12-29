import { z } from "zod";
import { DATASET_SCHEMA_VERSION } from "./dataset";
import { recordSchema } from "./schema";
import { SITE_URL } from "./site";

// Structural documentation only. Cross-field and editorial checks stay in validateRecord.
const publishedRecord = z.strictObject({
  ...recordSchema.shape,
  draft: z.literal(false),
  last_checked: z.iso.date().describe("Date a person confirmed the recorded status."),
  fact_sources: recordSchema.shape.fact_sources.describe("Source IDs within this record, grouped by field."),
  sources: recordSchema.shape.sources.describe("Dated sources local to this record, including archive details."),
});

const snapshot = z.strictObject({
  schema_version: z.literal(DATASET_SCHEMA_VERSION).describe("Version of the export format."),
  count: z.number().int().nonnegative().describe("Number of records in the records array."),
  records: z.array(publishedRecord).describe("Published records in domain order. May be empty."),
});

export function datasetSchema() {
  return {
    ...z.toJSONSchema(snapshot, { target: "draft-2020-12" }),
    $id: SITE_URL + "/dataset.schema.json",
    title: "Peptide website records",
    description: "Published register snapshot. See " + SITE_URL + "/dataset for field meanings and validation limits.",
  };
}
