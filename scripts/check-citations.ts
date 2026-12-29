import { setTimeout as pause } from "node:timers/promises";
import { observeCitation } from "../lib/observe";
import { getRecords } from "../lib/records";
import { reviewEvidence } from "../lib/review-evidence";
import { domainSchema } from "../lib/schema";

async function main() {
  const [arg, ...extra] = process.argv.slice(2);
  const bulk = arg === "--published";
  if (!arg || extra.length || (!bulk && !domainSchema.safeParse(arg).success)) {
    throw new Error("Usage: npm run check:citations -- --published OR <record-domain>");
  }
  const records = getRecords(undefined, !bulk).filter((r) => bulk || r.domain === arg);
  if (!records.length) throw new Error("No matching records. No requests made.");
  let attempted = 0;
  for (const record of records) {
    const { candidates } = reviewEvidence(record);
    for (const [index, source] of record.sources.entries()) {
      const candidate = candidates.find((hit) => hit.index === index);
      const targets = source.archive_url ? ["source", "archive"] as const : ["source"] as const;
      for (const target of targets) {
        if (attempted) await pause(1200);
        const observation = await observeCitation(source, target);
        if (observation.signal !== "skipped") attempted++;
        console.log(JSON.stringify({
          domain: record.domain, id: source.id, accessed_on: source.accessed_on, target,
          recorded_archive: Boolean(source.archive_url), candidate_lookup: candidate?.checked ?? null,
          capture_relative_to_access: candidate?.timing ?? null, ...observation,
        }));
        if (observation.https_head_status === 429) throw new Error("Rate limited. Stopping citation checks.");
      }
    }
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Citation check incomplete.");
  process.exitCode = 1;
});
