import { expect, it } from "vitest";
import { getRecords } from "../lib/records";

it("keeps the public source directory free of draft records", () => {
  expect(getRecords(undefined, true).some((record) => record.draft)).toBe(false);
});
