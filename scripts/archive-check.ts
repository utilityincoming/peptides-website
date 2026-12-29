import { setTimeout as pause } from "node:timers/promises";
import { checkArchive } from "../lib/archive-check";
import { getRecords } from "../lib/records";
import { domainSchema } from "../lib/schema";

const args = process.argv.slice(2);
const filter = args[0]?.trim().toLowerCase();
if (args.length !== 1 || (filter !== "--all" && !domainSchema.safeParse(filter).success)) {
  console.error("Usage: npm run archive:check -- example.com or --all");
  process.exitCode = 1;
} else {
  const queue = getRecords(undefined, true)
    .filter((r) => filter === "--all" || r.domain === filter)
    .flatMap(({ domain, sources }) => sources.map((source) => ({
      domain, source, group: source.kind !== "other" ? 0 : source.id === "rdap" ? 2 : 1,
    })))
    .sort((a, b) => a.group - b.group);
  if (!queue.length) {
    console.error("No matching sources.");
    process.exitCode = 1;
  }
  for (const [index, { domain, source }] of queue.entries()) {
    if (index) await pause(1200);
    const result = await checkArchive(source);
    const metadata = source.id === "rdap" && result.state === "candidate"
      ? { state: result.state, timestamp: result.timestamp }
      : result;
    console.log(JSON.stringify({ domain, id: source.id, checked: new Date().toISOString().slice(0, 10), ...metadata }));
    if (result.state === "rate-limited") {
      console.error("Rate limited. Remaining sources were not checked.");
      process.exitCode = 1;
      break;
    }
  }
}
