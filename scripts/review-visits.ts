import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getRecords } from "../lib/records";
import { previewVisits, visitWorksheet } from "../lib/visit-review";

function readVisits(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("Cannot read the worksheet as UTF-8 JSON.");
  }
}

function main() {
  const args = process.argv.slice(2);
  const records = getRecords(undefined, true);
  if (!args.length) {
    const rows = visitWorksheet(records);
    if (!rows.length) return console.log("No drafts awaiting a status visit.");
    const file = join(mkdtempSync(join(tmpdir(), "peptides-visits-")), "visits.json");
    writeFileSync(file, JSON.stringify(rows, null, 2) + "\n", { flag: "wx", mode: 0o600 });
    console.log(`${rows.length} blank visit rows. Complete only visits confirmed by a person and remove unused rows.`);
    console.log(file);
    return;
  }
  if (args.length !== 2 || args[0] !== "--preview" || !args[1]) {
    throw new Error("Usage: npm run review:visits -- [--preview path-to-visits.json]");
  }
  const previews = previewVisits(records, readVisits(args[1]));
  const folder = mkdtempSync(join(tmpdir(), "peptides-draft-previews-"));
  for (const { candidate, review } of previews) {
    writeFileSync(join(folder, candidate.domain + ".json"), JSON.stringify(candidate, null, 2) + "\n",
      { flag: "wx", mode: 0o600 });
    console.log(candidate.domain, "· publication issues", review.publication_validation_issues.length);
  }
  console.log("Temporary draft copies only. Compare each with the current record. Delete local files after review.");
  console.log(folder);
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : "Visit review failed.");
  process.exitCode = 1;
}
