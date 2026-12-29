import { waybackSearch } from "../lib/publication";
import { getRecords } from "../lib/records";
import { domainSchema } from "../lib/schema";

const args = process.argv.slice(2);
const domain = domainSchema.safeParse(args[0]?.trim().toLowerCase());

if (!domain.success || args.length !== 1) {
  console.error("Usage: npm run archive:sources -- example.com");
  process.exitCode = 1;
} else {
  // Editors need to check sources before publication. Never fetch or save a capture.
  const record = getRecords(undefined, true).find((item) => item.domain === domain.data);
  if (!record) {
    console.error("No record for this domain.");
    process.exitCode = 1;
  } else if (!record.sources.length) {
    console.log("No sources recorded.");
  } else {
    console.log("Wayback searches only. Verify the capture date and contents before copying a snapshot URL.");
    for (const source of record.sources) {
      console.log(`\n[${source.id}] Accessed ${source.accessed_on} · ${source.url}`);
      console.log(waybackSearch(source.url));
    }
  }
}
