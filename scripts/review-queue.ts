import { getRecords } from "../lib/records";
import { HUMAN_REVIEW, publicationPreflight } from "../lib/publication";

const records = getRecords(undefined, true);
const drafts = records.filter((record) => record.draft);
const published = records.length - drafts.length;
console.log(`Published: ${published}; drafts: ${drafts.length}; remaining to 25 published: ${Math.max(0, 25 - published)}`);
for (const record of drafts) {
  console.log(JSON.stringify(publicationPreflight(record)));
}
console.log("\nHuman review required for every draft, even if publication_validation_issues is empty:");
for (const check of HUMAN_REVIEW) console.log(`- [ ] ${check}`);
console.log("Local preflight only. Null or unchecked fields are not proof of absence; this does not approve, publish or modify records.");
