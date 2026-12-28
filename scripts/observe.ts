import { getRecords } from "../lib/records";
import { observeDomain } from "../lib/observe";

const [arg, ...extra] = process.argv.slice(2);
if (!arg || extra.length) {
  console.error("Usage: npm run observe -- <record-domain> OR npm run observe -- --published");
  process.exitCode = 1;
} else {
  // Explicit domain may be a draft for local research. Bulk mode is published only.
  const records = getRecords(undefined, arg !== "--published");
  const domains = arg === "--published" ? records.map((r) => r.domain) : records.filter((r) => r.domain === arg).map((r) => r.domain);
  if (arg !== "--published" && domains.length === 0) {
    console.error("Domain is not in the local register. No request made.");
    process.exitCode = 1;
  } else {
    console.log("Unverified transport observations; not publication evidence. No records will be changed.");
    for (const domain of domains) {
      console.log(JSON.stringify(await observeDomain(domain)));
      if (domains.length > 1) await new Promise((resolve) => setTimeout(resolve, 750));
    }
    if (domains.length === 0) console.log("No published records to observe.");
  }
}
