import { lookupRegistration } from "../lib/rdap";
import { todayUtc } from "../lib/validate";

const [domain, ...extra] = process.argv.slice(2);

if (!domain || extra.length > 0) {
  console.error("Usage: npm run rdap -- example.com");
  process.exitCode = 1;
} else {
  const result = await lookupRegistration(domain);
  if (result.ok) {
    console.log(`Registered on: ${result.registeredOn}`);
    console.log(`Source:        ${result.sourceUrl}`);
    console.log(`Accessed on:   ${todayUtc()}`);
  } else {
    console.error(result.message);
    process.exitCode = 1;
  }
}
