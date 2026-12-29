import followUp from "../docs/archive-follow-up.json" with { type: "json" };
import { captureDate } from "./archive-check";
import snapshot from "../docs/review-evidence.json" with { type: "json" };
import { publicationPreflight } from "./publication";
import type { SiteRecord } from "./schema";

const archiveLookups = [...followUp.archives, ...snapshot.archives];

/** Reports are dated observations. Do not carry them across a changed citation. */
export function reviewEvidence(record: SiteRecord) {
  const review = publicationPreflight(record);
  const candidates = record.sources.flatMap((source, index) => {
    const url = new URL(source.url);
    if (source.archive_url || url.username || url.password || url.search) return [];
    const hit = archiveLookups.find((row) =>
      row.domain === record.domain && row.id === source.id && row.url === source.url &&
      row.accessed === source.accessed_on);
    if (!hit) return [];
    const date = captureDate(hit.timestamp);
    if (!date || date > hit.checked) return [];
    const timing = date < source.accessed_on ? "before" : date > source.accessed_on ? "after" : "on";
    const stamp = hit.timestamp.replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, "$1-$2-$3 $4:$5:$6 UTC");
    const replay = source.id === "rdap" ? null :
      "https://web.archive.org/web/" + hit.timestamp + "/" + source.url.split("#")[0];
    return [{ index, stamp, replay, timing, checked: hit.checked }];
  });

  const letters = record.public_actions.flatMap((action) => {
    if (action.issuer !== "U.S. Food and Drug Administration" || action.type !== "Warning letter") return [];
    const entry = snapshot.fda.letters.find((row) =>
      row.domain === record.domain && row.issued === action.date &&
      action.title === row.recipient + " — MARCS-CMS " + row.caseId &&
      row.index.startsWith("https://www.fda.gov/inspections-compliance-enforcement-and-criminal-investigations/compliance-actions-and-activities/warning-letters?") &&
      record.sources.some((source) => source.kind === "regulator" &&
        action.source_ids.includes(source.id) && source.url === row.url));
    return entry ? [{ ...entry, checked: snapshot.fda.checked, sourceIds: action.source_ids }] : [];
  });
  return { record, review, candidates, letters };
}
