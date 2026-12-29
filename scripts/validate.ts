import path from "node:path";
import { formatIssue, loadDirectory } from "../lib/validate";

const { records, issues } = loadDirectory(path.join(process.cwd(), "data", "sites"));

if (issues.length > 0) {
  console.error(issues.map(formatIssue).join("\n\n"));
  console.error(`\nValidation failed: ${issues.length} problem(s).`);
  process.exitCode = 1;
} else if (process.env.CI) {
  console.log("Validation passed.");
} else {
  const drafts = records.filter((record) => record.draft).length;
  console.log(`Validation passed: ${records.length} record(s), ${drafts} draft(s).`);
}
