import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { SiteRecord } from "../lib/schema";
import { loadDirectory, validateRecord } from "../lib/validate";

const TODAY = "2026-01-15";
const fixtures = path.join(import.meta.dirname, "fixtures");
const check = (rule: string, outcome: "pass" | "fail") =>
  loadDirectory(path.join(fixtures, rule, outcome), TODAY).issues;

const rules: { rule: string; field: string; reason: RegExp }[] = [
  { rule: "source-url-credentials", field: "sources[0].url", reason: /must not contain URL credentials/ },
  { rule: "fact-without-source", field: "registered_on", reason: /has no source/ },
  { rule: "unresolved-source", field: "fact_sources.registered_on", reason: /"missing" is not in sources/ },
  { rule: "source-without-archive", field: "sources[1]", reason: /archive_url, or an archive_note/ },
  { rule: "future-date", field: "last_checked", reason: /in the future/ },
  { rule: "history-order", field: "history[1].date", reason: /oldest first/ },
  { rule: "public-action-source", field: "public_actions[0].source_ids", reason: /regulator, court, official/ },
  { rule: "verdict-words", field: "history[0].change", reason: /verdict word "legit"/ },
  { rule: "domain-filename", field: "domain", reason: /does not match the filename/ },
  { rule: "redirect-target", field: "redirects_to", reason: /required when status is redirected/ },
];

describe.each(rules)("rule: $rule", ({ rule, field, reason }) => {
  it("accepts the passing fixture", () => {
    expect(check(rule, "pass")).toEqual([]);
  });

  it("rejects the failing fixture with file, field and reason", () => {
    expect(check(rule, "fail")).toEqual([
      { file: "example.com.json", field, reason: expect.stringMatching(reason) },
    ]);
  });
});

const base = () =>
  JSON.parse(readFileSync(path.join(fixtures, "fact-without-source/pass/example.com.json"), "utf8")) as SiteRecord;

function fieldsFor(edit: (record: SiteRecord) => void): string[] {
  const record = base();
  edit(record);
  return validateRecord(record, "example.com.json", TODAY).issues.map((issue) => issue.field);
}

describe("every kind of fact needs a source when published", () => {
  it.each<[string, (record: SiteRecord) => void]>([
    ["status", (r) => { r.fact_sources.status = []; }],
    ["last_checked", (r) => { r.fact_sources.last_checked = []; }],
    ["last_seen_online", (r) => { r.fact_sources.last_seen_online = []; }],
    ["claimed_since", (r) => { r.fact_sources.claimed_since = []; }],
    ["redirects_to", (r) => { r.status = "redirected"; r.redirects_to = "example.org"; }],
    ["disclosures.legal_entity", (r) => { r.disclosures.legal_entity.source_ids = []; }],
    ["disclosures.address", (r) => { r.disclosures.address.source_ids = []; }],
    ["history[0]", (r) => { r.history = [{ date: "2025-01-01", change: "Moved.", source_ids: [] }]; }],
    ["similar_names[0]", (r) => { r.similar_names = [{ domain: "example.net", note: "Other ending.", source_ids: [] }]; }],
  ])("%s", (field, edit) => {
    expect(fieldsFor(edit)).toEqual([field]);
  });

  it("public_actions", () => {
    expect(
      fieldsFor((r) => {
        r.public_actions = [{ type: "Letter", issuer: "Agency", date: "2025-01-01", title: "A", source_ids: [] }];
      }),
    ).toContain("public_actions[0]");
  });
});

describe("drafts", () => {
  it("may have unsourced facts and no check date", () => {
    expect(
      fieldsFor((r) => {
        r.draft = true;
        r.last_checked = null;
        r.fact_sources.registered_on = [];
      }),
    ).toEqual([]);
  });

  it("must have a check date once published", () => {
    expect(fieldsFor((r) => { r.last_checked = null; })).toEqual(["last_checked"]);
  });

  it("still follow the other rules", () => {
    expect(fieldsFor((r) => { r.draft = true; r.registered_on = "2030-01-01"; })).toEqual(["registered_on"]);
  });
});

describe("wording", () => {
  const history = (change: string) => (r: SiteRecord) => {
    r.history = [{ date: "2025-01-01", change, source_ids: ["home"] }];
  };

  it.each([
    "scam", "Fraud", "LEGIT", "shady", "trusted", "best",
    "scammers", "fraudulent", "legitimate", "untrustworthy",
  ])("rejects %s", (word) => {
    expect(fieldsFor(history(`Called ${word}.`))).toEqual(["history[0].change"]);
  });

  it("matches whole words only", () => {
    expect(fieldsFor(history("The bestowed domain was entrusted to a shaded page."))).toEqual([]);
  });

  it("is not avoided by dropping the space after a full stop", () => {
    expect(fieldsFor(history("A scam.the site moved."))).toEqual(["history[0].change"]);
  });
});

describe("structure", () => {
  it("rejects link targets that are not http or https", () => {
    expect(fieldsFor((r) => { r.sources[0]!.url = "javascript:alert(1)"; })).toEqual(["sources[0].url"]);
  });

  it("rejects credentials in archive links without echoing them in errors", () => {
    const record = base();
    record.sources[0]!.archive_url = "https://example-user:example-password@example.org/";
    const issues = validateRecord(record, "example.com.json", TODAY).issues;
    expect(issues).toEqual([{ file: "example.com.json", field: "sources[0].archive_url", reason: "must not contain URL credentials" }]);
  });

  it("rejects impossible dates, uppercase domains and unknown fields", () => {
    expect(fieldsFor((r) => { r.registered_on = "2025-02-30"; })).toEqual(["registered_on"]);
    expect(fieldsFor((r) => { r.domain = "Example.com"; })).toEqual(["domain"]);
    expect(fieldsFor((r) => { Object.assign(r, { score: 5 }); })).toEqual(["(record)"]);
  });

  it("ties a disclosure's date to its result", () => {
    expect(fieldsFor((r) => { r.disclosures.address.checked_on = null; })).toEqual(["disclosures.address.checked_on"]);
  });

  it("rejects duplicate source ids", () => {
    expect(fieldsFor((r) => { r.sources.push({ ...r.sources[0]! }); })).toEqual(["sources[2].id"]);
  });
});

it("reports invalid JSON, stray files and missing directories", () => {
  const directory = mkdtempSync(path.join(tmpdir(), "records-"));
  try {
    writeFileSync(path.join(directory, "example.com.json"), "{");
    writeFileSync(path.join(directory, "notes.txt"), "");
    expect(loadDirectory(directory).issues.map((issue) => issue.file)).toEqual(["example.com.json", "notes.txt"]);
  } finally {
    rmSync(directory, { recursive: true });
  }
  expect(loadDirectory(directory).issues).toHaveLength(1);
});
