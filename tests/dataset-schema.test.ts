import { expect, it } from "vitest";
import { makeDataset, serializeDataset } from "../lib/dataset";
import { datasetSchema } from "../lib/dataset-schema";
import { getRecords } from "../lib/records";
import { recordSchema } from "../lib/schema";
import { SITE_URL } from "../lib/site";

it("documents all record fields and narrows the published shape", () => {
  const schema = JSON.parse(JSON.stringify(datasetSchema()));
  expect(schema.$id).toBe(SITE_URL + "/dataset.schema.json");
  expect(schema.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
  expect(schema.properties.schema_version.const).toBe(1);
  const record = schema.properties.records.items;
  expect(record.additionalProperties).toBe(false);
  expect(Object.keys(record.properties).sort()).toEqual(Object.keys(recordSchema.shape).sort());
  expect(record.properties.draft.const).toBe(false);
  expect(record.properties.last_checked.type).toBe("string");
  expect(record.properties.last_checked.format).toBe("date");
});

it("preserves the original attachment bytes and excludes drafts", () => {
  const records = getRecords(undefined, true);
  const expected = makeDataset(records.filter((r) => !r.draft));
  expect(serializeDataset(makeDataset(records))).toBe(JSON.stringify(expected, null, 2) + "\n");
  expect(makeDataset(records.filter((r) => r.draft))).toEqual({ schema_version: 1, count: 0, records: [] });
  for (const r of records.filter((r) => r.draft)) {
    expect(JSON.stringify(datasetSchema())).not.toContain(JSON.stringify(r.domain));
  }
});
