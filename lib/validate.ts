import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { DISCLOSURE_FIELDS, OFFICIAL_SOURCE_KINDS, recordSchema, SCALAR_FACTS, type SiteRecord } from "./schema";

export interface Issue {
  file: string;
  field: string;
  reason: string;
}

export interface LoadedDirectory {
  records: SiteRecord[];
  issues: Issue[];
}

type Report = (field: string, reason: string) => void;

const VERDICT_WORDS = [
  "scam(?:s|my|med|ming|mers?)?",
  "fraud(?:s|sters?|ulent|ulently)?",
  "legit(?:imate|imately|imacy)?",
  "shad(?:y|ier|iest)",
  "(?:un)?trusted",
  "(?:un)?trustworthy",
  "best",
];
const VERDICT_PATTERN = new RegExp(`(?<![a-z])(?:${VERDICT_WORDS.join("|")})(?![a-z])`, "gi");

/** Today in UTC, so a local run and CI agree. */
export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatPath(segments: readonly PropertyKey[]): string {
  return segments.reduce<string>(
    (out, part) => (typeof part === "number" ? `${out}[${part}]` : out ? `${out}.${String(part)}` : String(part)),
    "",
  );
}

/** Every fact in a record that carries its own list of source ids. */
function citedFacts(record: SiteRecord): { field: string; idsField: string; ids: string[]; stated: boolean }[] {
  return [
    ...SCALAR_FACTS.map((name) => ({
      field: name,
      idsField: `fact_sources.${name}`,
      ids: record.fact_sources[name],
      stated: record[name] !== null,
    })),
    ...DISCLOSURE_FIELDS.map((name) => ({
      field: `disclosures.${name}`,
      idsField: `disclosures.${name}.source_ids`,
      ids: record.disclosures[name].source_ids,
      stated: record.disclosures[name].result !== "not_checked",
    })),
    ...(["public_actions", "similar_names", "history"] as const).flatMap((list) =>
      record[list].map((entry, i) => ({
        field: `${list}[${i}]`,
        idsField: `${list}[${i}].source_ids`,
        ids: entry.source_ids,
        stated: true,
      })),
    ),
  ];
}

function checkFactsHaveSources(record: SiteRecord, report: Report) {
  if (record.draft) return;
  if (record.last_checked === null) report("last_checked", "is required in a published record");
  for (const fact of citedFacts(record)) {
    if (fact.stated && fact.ids.length === 0) report(fact.field, `has no source; add one to ${fact.idsField}`);
  }
}

function checkSources(record: SiteRecord, report: Report) {
  const known = new Set<string>();
  record.sources.forEach((source, i) => {
    if (known.has(source.id)) report(`sources[${i}].id`, `duplicate source id "${source.id}"`);
    known.add(source.id);
    for (const field of ["url", "archive_url"] as const) {
      const value = source[field];
      if (value === null) continue;
      const url = new URL(value);
      if (url.username || url.password) {
        report(`sources[${i}].${field}`, "must not contain URL credentials");
      }
    }
    if (source.archive_url === null && source.archive_note === null) {
      report(`sources[${i}]`, "needs an archive_url, or an archive_note saying why there is none");
    }
  });
  for (const fact of citedFacts(record)) {
    for (const id of fact.ids) {
      if (!known.has(id)) report(fact.idsField, `source id "${id}" is not in sources`);
    }
  }
}

function checkDates(record: SiteRecord, today: string, report: Report) {
  const dates: [string, string | null][] = [
    ["last_checked", record.last_checked],
    ["last_seen_online", record.last_seen_online],
    ["registered_on", record.registered_on],
    ["claimed_since", record.claimed_since],
    ...DISCLOSURE_FIELDS.map((name): [string, string | null] => [
      `disclosures.${name}.checked_on`,
      record.disclosures[name].checked_on,
    ]),
    ...record.public_actions.map((action, i): [string, string] => [`public_actions[${i}].date`, action.date]),
    ...record.history.map((entry, i): [string, string] => [`history[${i}].date`, entry.date]),
    ...record.sources.map((source, i): [string, string] => [`sources[${i}].accessed_on`, source.accessed_on]),
  ];
  for (const [field, date] of dates) {
    // Slicing lets a partial date (2026 or 2026-12) be compared at its own precision.
    if (date !== null && date > today.slice(0, date.length)) {
      report(field, `${date} is in the future (today is ${today} UTC)`);
    }
  }
  record.history.forEach((entry, i) => {
    const previous = record.history[i - 1];
    if (previous && entry.date < previous.date) {
      report(`history[${i}].date`, `${entry.date} comes after ${previous.date}; list history oldest first`);
    }
  });
}

function checkPublicActions(record: SiteRecord, report: Report) {
  const official = new Set(
    record.sources
      .filter((source) => (OFFICIAL_SOURCE_KINDS as readonly string[]).includes(source.kind))
      .map((source) => source.id),
  );
  record.public_actions.forEach((action, i) => {
    if (!action.source_ids.some((id) => official.has(id))) {
      report(
        `public_actions[${i}].source_ids`,
        `must cite a source whose kind is one of: ${OFFICIAL_SOURCE_KINDS.join(", ")}`,
      );
    }
  });
}

function checkWording(record: SiteRecord, report: Report) {
  // Domains and URLs are names, not descriptions, so "best-example.com" is not a verdict.
  const names = [record.domain, record.redirects_to, ...record.similar_names.map((entry) => entry.domain)]
    .filter((name): name is string => name !== null)
    .sort((a, b) => b.length - a.length);

  const prose: [string, string][] = [
    ...record.public_actions.flatMap((action, i): [string, string][] => [
      // action.title is exempt: it quotes the issuer.
      [`public_actions[${i}].type`, action.type],
      [`public_actions[${i}].issuer`, action.issuer],
    ]),
    ...record.similar_names.map((entry, i): [string, string] => [`similar_names[${i}].note`, entry.note]),
    ...record.history.map((entry, i): [string, string] => [`history[${i}].change`, entry.change]),
    ...record.sources.flatMap((source, i): [string, string][] => [
      [`sources[${i}].id`, source.id],
      [`sources[${i}].archive_note`, source.archive_note ?? ""],
    ]),
  ];
  if (record.affiliation) {
    prose.push(
      ["affiliation.relationship", record.affiliation.relationship],
      ["affiliation.note", record.affiliation.note],
    );
  }

  for (const [field, value] of prose) {
    let remaining = value.replace(/https?:\/\/\S+/gi, " ");
    for (const name of names) remaining = remaining.replaceAll(name, " ");
    const found = new Set((remaining.match(VERDICT_PATTERN) ?? []).map((word) => word.toLowerCase()));
    for (const word of found) report(field, `contains the verdict word "${word}"; describe, do not conclude`);
  }
}

/** Check one parsed JSON value against the schema and every editorial rule. */
export function validateRecord(
  raw: unknown,
  file: string,
  today: string = todayUtc(),
): { record: SiteRecord | null; issues: Issue[] } {
  const issues: Issue[] = [];
  const report: Report = (field, reason) => issues.push({ file, field, reason });

  const parsed = recordSchema.safeParse(raw);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) report(formatPath(issue.path) || "(record)", issue.message);
    return { record: null, issues };
  }

  const record = parsed.data;
  if (path.basename(file) !== `${record.domain}.json`) {
    report("domain", `"${record.domain}" does not match the filename; expected ${record.domain}.json`);
  }
  checkFactsHaveSources(record, report);
  checkSources(record, report);
  checkDates(record, today, report);
  checkPublicActions(record, report);
  checkWording(record, report);
  return { record, issues };
}

/** Read and check every record in a directory. */
export function loadDirectory(directory: string, today: string = todayUtc()): LoadedDirectory {
  if (!existsSync(directory)) {
    return { records: [], issues: [{ file: directory, field: "(directory)", reason: "does not exist" }] };
  }
  const records: SiteRecord[] = [];
  const issues: Issue[] = [];
  for (const name of readdirSync(directory).sort()) {
    if (name.startsWith(".")) continue;
    if (!name.endsWith(".json")) {
      issues.push({ file: name, field: "(file)", reason: "only <domain>.json files belong here" });
      continue;
    }
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(path.join(directory, name), "utf8"));
    } catch (error) {
      issues.push({ file: name, field: "(file)", reason: `is not valid JSON: ${(error as Error).message}` });
      continue;
    }
    const result = validateRecord(raw, name, today);
    issues.push(...result.issues);
    if (result.record) records.push(result.record);
  }
  return { records, issues };
}

export function formatIssue(issue: Issue): string {
  return `${issue.file}\n  field:  ${issue.field}\n  reason: ${issue.reason}`;
}
