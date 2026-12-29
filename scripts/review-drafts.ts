import { draftChecklist } from "../lib/publication";
import { getRecords } from "../lib/records";
import { domainSchema } from "../lib/schema";

const args = process.argv.slice(2);
const domain = args[0]?.trim().toLowerCase();
if (args.length > 1 || (args.length && !domainSchema.safeParse(domain).success)) {
  console.error("Usage: npm run review:drafts -- [example.com]");
  process.exitCode = 1;
} else {
  const drafts = getRecords(undefined, true).filter((r) => r.draft && (!domain || r.domain === domain));
  if (domain && !drafts.length) {
    console.error("No draft for this domain.");
    process.exitCode = 1;
  } else {
    console.log(`Drafts: ${drafts.length}. Local checklist only. Verify every source and capture by hand.`);
    for (const record of drafts) console.log("\n" + draftChecklist(record));
  }
}
