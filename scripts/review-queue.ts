import { editorialReview, queueOptions } from "../lib/editorial-review";
import { HUMAN_REVIEW } from "../lib/publication";
import { getRecords } from "../lib/records";

const options = queueOptions(process.argv.slice(2));
if (!options) {
  console.error("Usage: npm run review:queue -- [--summary] [--days positive-integer]");
  process.exitCode = 1;
} else {
  const { summary, drafts, reminders } = editorialReview(getRecords(undefined, true), options.days);
  console.log(JSON.stringify(summary));
  if (!options.summary) {
    console.log("\nDraft publication checks");
    for (const draft of drafts) console.log(JSON.stringify(draft));
    console.log("\nSource reminders by access date. Age alone does not establish a change.");
    for (const reminder of reminders) console.log(JSON.stringify(reminder));
    console.log("\nHuman review required for every draft, even if publication_validation_issues is empty:");
    for (const check of HUMAN_REVIEW) console.log(`- [ ] ${check}`);
    console.log("Local preflight only. No pages fetched or records changed.");
  }
}
