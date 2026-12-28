import { getRecords } from "../lib/records";
import { DISCLOSURE_FIELDS } from "../lib/schema";

const records = getRecords(undefined, true);
const drafts = records.filter((record) => record.draft);
const published = records.length - drafts.length;
console.log(`Published: ${published}; drafts: ${drafts.length}; remaining to 25 published: ${Math.max(0, 25 - published)}`);
for (const record of drafts) {
  const pending = DISCLOSURE_FIELDS.filter((field) => record.disclosures[field].result === "not_checked");
  console.log(JSON.stringify({
    domain: record.domain,
    last_checked: record.last_checked,
    registered_on_recorded: record.registered_on !== null,
    disclosures_not_checked: pending,
    source_count: record.sources.length,
    human_review_required: true,
  }));
}
console.log("Local review queue only. This is not a readiness score and does not publish or modify records.");
