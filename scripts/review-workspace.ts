import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { getRecords } from "../lib/records";
import { renderWorkspace } from "../lib/review-workspace";
import { domainSchema } from "../lib/schema";

const args = process.argv.slice(2);
const domain = args[0]?.trim().toLowerCase();
if (args.length > 1 || (args.length && !domainSchema.safeParse(domain).success)) {
  console.error("Usage: npm run review:workspace -- [example.com]");
  process.exitCode = 1;
} else {
  const records = getRecords(undefined, true);
  const html = renderWorkspace(records, domain);
  if (!html) {
    console.error("No matching drafts. No file created.");
    process.exitCode = 1;
  } else {
    const directory = mkdtempSync(join(tmpdir(), "peptides-review-"));
    const file = join(directory, "review.html");
    writeFileSync(file, html, { flag: "wx", mode: 0o600 });
    console.log("Open this local snapshot in a browser. Delete it after review.");
    console.log(pathToFileURL(file).href);
  }
}
