import React, { type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DISCLOSURE_LABELS, RESULT_LABELS, STATUS_LABELS } from "./labels";
import { isListedHost } from "./links";
import { HUMAN_REVIEW, waybackSearch } from "./publication";
import { DISCLOSURE_FIELDS, type SiteRecord } from "./schema";

import { MILESTONE, REMINDER_DAYS, sourceAges } from "./editorial-review";
import { todayUtc } from "./validate";
import { reviewEvidence } from "./review-evidence";

const styles = `
  * { box-sizing:border-box }
  body { margin:0 auto; padding:clamp(14px,4vw,56px); max-width:1280px; color:#172d40; background:#f4f5f2;
    font:16px/1.5 system-ui,sans-serif; overflow-wrap:anywhere }
  h1,h2,h3,p { margin:0 0 .55rem }
  h1 { font:normal clamp(30px,4vw,46px)/1.15 Georgia,serif }
  h2 { font-size:19px } h3,small { font-size:14px; color:#475e70 }
  .backlog { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr)); gap:.5rem 2rem; padding-left:2rem }
  .backlog li { background:white; padding:.6rem; border-left:3px solid #18547b }
  .backlog small { display:block }
  header { margin-bottom:24px; max-width:76ch }
  a { color:#18547b; text-underline-offset:3px }
  :focus-visible { outline:3px solid #256387; outline-offset:3px }
  details { background:white; border:1px solid #cad2d6; margin:12px 0 }
  summary { cursor:pointer; padding:16px; font-weight:600 }
  summary small { display:block; margin-left:20px; font-weight:400 }
  details[open] summary { background:#e3ecf1 }
  fieldset { display:flex; flex-wrap:wrap; gap:4px 20px; border:1px solid #cad2d6; min-width:0 }
  legend { font-weight:600 }
  .evidence { padding:12px; background:#eef3f5; margin:10px 0; border-left:3px solid #47677c }
  @supports selector(:has(*)) {
    body:has(#reminders:checked) details:not(:target):not(.reminders),
    body:has(#issues:checked) details:not(:target):not(.issues),
    body:has(#disclosures:checked) details:not(:target):not(.disclosures),
    body:has(#registry:checked) details:not(:target):not(.registry),
    body:has(#archives:checked) details:not(:target):not(.archives),
    body:has(#letters:checked) details:not(:target):not(.letters) { display:none }
  }
  @supports not selector(:has(*)) { fieldset { display:none } }
  .columns,.dates { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:22px }
  .columns,footer { padding:18px }
  .dates { gap:12px }
  section,footer { border-top:1px solid #ccd5da; padding-top:14px; margin-top:14px }
  aside { min-width:0 }
  article { padding:14px 0; border-top:1px solid #ccd5da; scroll-margin:14px }
  article:target { background:#edf4fa; outline:2px solid #38647d }
  label { display:flex; align-items:baseline; gap:8px; padding:6px 0; cursor:pointer }
  input { flex:none; accent-color:#365775; width:16px; height:16px }
  code { font-size:14px }
  @media screen and (min-width:850px) {
    aside { position:sticky; top:14px; max-height:88vh; overflow:auto; align-self:start; padding:4px 14px 4px 4px }
  }
  @media (max-width:849px) { .columns { grid-template-columns:minmax(0,1fr) } }
  @media print { article,label { break-inside:avoid } details { break-before:page } }
`;

function Task({ children }: { children: ReactNode }) {
  return <label><input type="checkbox" autoComplete="off" /><span>{children}</span></label>;
}

type Entry = ReturnType<typeof reviewEvidence> & { ages: ReturnType<typeof sourceAges> };

function categories({ review, candidates, letters, ages }: Entry) {
  return [
    "all",
    ages.some((s) => s.reminder) && "reminders",
    review.publication_validation_issues.length && "issues",
    review.disclosures_not_checked.length && "disclosures",
    !review.registered_on_recorded && "registry",
    candidates.length && "archives",
    letters.length && "letters",
  ].filter(Boolean);
}

function Draft({ entry, all, single }: { entry: Entry; all: readonly SiteRecord[]; single: boolean }) {
  const { record: r, review, candidates, letters } = entry;
  const anchor = (index: number) => r.domain + "-source-" + (index + 1);
  const refs = (ids: string[]) => ids.map((id) => {
    const i = r.sources.findIndex((s) => s.id === id);
    return <React.Fragment key={id}> <a href={"#" + anchor(i)} aria-label={"Source " + (i + 1) + ", " + id}>[{i + 1}]</a></React.Fragment>;
  });
  function external(url: string, title: string) {
    if (all.some((record) => isListedHost(url, record))) return <code>{url}</code>;
    return <a href={url} target="_blank" rel="nofollow noopener noreferrer">{title}</a>;
  }
  return (
    <details id={`draft-${r.domain}`} className={categories(entry).join(" ")} open={single}>
      <summary><code>{r.domain}</code>
        <small>Draft · Publication issues: {review.publication_validation_issues.length} · Unchecked disclosures: {review.disclosures_not_checked.length} · Sources: {r.sources.length} · Source reminders: {entry.ages.filter((s) => s.reminder).length}</small>
        <small>{!review.registered_on_recorded && "Registry date unrecorded · "}Archive candidates: {candidates.length} · FDA reviews: {letters.length}</small>
      </summary>
      <div className="columns">
        <div>
          <h2>Publication validation</h2>
          {review.publication_validation_issues.length === 0 && <p>No validation issues. Human review still required.</p>}
          {review.publication_validation_issues.map(({ field, reason }, i) =>
            <p key={i}><code>{field}</code> · {reason}</p>)}
          <section>
            <h2>Evidence to check</h2>
            {!review.registered_on_recorded && <Task>Check the registry registration event for {r.domain}.</Task>}
            {review.disclosures_not_checked.map((key) =>
              <Task key={key}>{DISCLOSURE_LABELS[key]} · Check the exact pages and record the date and source IDs.</Task>)}
            {candidates.length > 0 && <p>Archive candidates {refs(candidates.map(({ index }) => r.sources[index]!.id))}</p>}
            {review.registered_on_recorded && !review.disclosures_not_checked.length && !candidates.length &&
              <p>No unchecked disclosure, missing registry date or matching archive candidate in this snapshot.</p>}
          </section>
          <section>
            <h2>Status and dates</h2>
            <p>Status · {STATUS_LABELS[r.status]}{refs(r.fact_sources.status)}</p>
            <p>Last checked · {r.last_checked ?? "Not recorded"}{refs(r.fact_sources.last_checked)}</p>
            <p>Last seen online · {r.last_seen_online ?? "Not recorded"}{refs(r.fact_sources.last_seen_online)}</p>
            <p>Redirect target · {r.redirects_to ?? "Not recorded"}{refs(r.fact_sources.redirects_to)}</p>
            <div className="dates">
              <div><h3>Registry date</h3>{r.registered_on ?? "Not recorded"}{refs(r.fact_sources.registered_on)}</div>
              <div><h3>Site’s stated date</h3>{r.claimed_since ?? "Not recorded"}{refs(r.fact_sources.claimed_since)}</div>
            </div>
          </section>
          <section>
            <h2>Disclosures</h2>
            {DISCLOSURE_FIELDS.map((key) => {
              const d = r.disclosures[key];
              return <p key={key}><strong>{DISCLOSURE_LABELS[key]}</strong> · {RESULT_LABELS[d.result]}
                {d.checked_on && " on the pages checked as of " + d.checked_on}{refs(d.source_ids)}</p>;
            })}
          </section>
          <section>
            <h2>Affiliation</h2>
            <p>{r.affiliation ? r.affiliation.relationship + " · " + r.affiliation.note : "Not recorded. Confirm with the operator."}</p>
            <h2>Public actions</h2>
            {!r.public_actions.length && <p>None recorded.</p>}
            {r.public_actions.map((a, i) => <p key={i}>{a.date} · {a.issuer} · {a.type} · {a.title}{refs(a.source_ids)}</p>)}
            {letters.map((letter) => (
              <div className="evidence" key={letter.caseId}>
                <h3>FDA index review · {letter.checked} Central</h3>
                <p>Case {letter.caseId} · Issued {letter.issued} · Posted {letter.posted}{refs(letter.sourceIds)}</p>
                <p>{external(letter.index, "FDA index row for " + letter.caseId)} · Response Letter: {letter.response} · Closeout Letter: {letter.closeout}</p>
                <p>These cells describe the row on the review date. Later correspondence may change the status.</p>
                <Task>Recheck the recipient, case number and dates against the original letter and any follow-up.</Task>
              </div>
            ))}
            <h2>Similar names</h2>
            {!r.similar_names.length && <p>None recorded.</p>}
            {r.similar_names.map((s, i) => <p key={i}>{s.domain} · {s.note}{refs(s.source_ids)}</p>)}
            <h2>History</h2>
            {!r.history.length && <p>No entries recorded.</p>}
            {r.history.map((entry, i) => <p key={i}>{entry.date} · {entry.change}{refs(entry.source_ids)}</p>)}
          </section>
        </div>
        <aside aria-label={"Sources for " + r.domain}>
          <h2>Sources and archives</h2>
          <p>Copy listed-site URLs manually. A Wayback search does not confirm a capture.</p>
          {!r.sources.length && <p>No sources recorded.</p>}
          {r.sources.map((s, i) => (
            <article key={s.id} id={anchor(i)} tabIndex={-1}>
              <h3>[{i + 1}] {s.id} · {s.kind} · Accessed {s.accessed_on}</h3>
              <p>{entry.ages[i]!.age_days} days since access{entry.ages[i]!.reminder && " · Review reminder"}</p>
              <p>{external(s.url, s.url)}</p>
              {s.archive_url && <p>{external(s.archive_url, "Recorded archive copy")}</p>}
              {s.archive_note && <p>Archive note · {s.archive_note}</p>}
              {candidates.filter((hit) => hit.index === i).map((hit) => (
                <div className="evidence" key={hit.index}>
                  <h3>Unverified candidate · Lookup {hit.checked} UTC</h3>
                  <p>Capture date {hit.timing} the recorded access date ({s.accessed_on}). Compare the cited page and observation before use.</p>
                  {hit.replay ? external(hit.replay, "Review capture · " + hit.stamp) :
                    <p>{hit.stamp} · Registry metadata only</p>}
                </div>
              ))}
              {s.id !== "rdap" && <p>{external(waybackSearch(s.url), "Search Wayback for source " + (i + 1))}</p>}
              <Task>Compare source [{i + 1}] with the cited fields and dates.</Task>
              <Task>Check the capture date and contents or review the archive note for [{i + 1}].</Task>
            </article>
          ))}
        </aside>
      </div>
      <footer>
        <h2>Manual review · {r.domain}</h2>
        {HUMAN_REVIEW.map((task) => <Task key={task}>{task}</Task>)}
        <a href="#queue">Back to draft list</a>
      </footer>
    </details>
  );
}

export function renderWorkspace(records: readonly SiteRecord[], domain?: string) {
  const drafts = records.filter((r) => r.draft && (domain === undefined || domain === r.domain));
  if (!drafts.length) return null;
  const today = todayUtc();
  const entries = drafts.map((record) => ({ ...reviewEvidence(record), ages: sourceAges(record, today) }));
  const published = records.filter((r) => !r.draft).map((r) => r.domain).sort();
  const candidates = entries.slice().sort((a, b) =>
    a.review.publication_validation_issues.length - b.review.publication_validation_issues.length ||
    a.record.domain.localeCompare(b.record.domain));
  const filters = [
    ["all", "All drafts"], ["issues", "Publication issues"], ["reminders", "Source reminders"],
    ["disclosures", "Unchecked disclosures"], ["registry", "Missing registry dates"],
    ["archives", "Archive candidates"], ["letters", "FDA reviews"],
  ] as const;
  return "<!doctype html>" + renderToStaticMarkup(
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="referrer" content="no-referrer" />
        <meta httpEquiv="x-dns-prefetch-control" content="off" />
        <meta httpEquiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'" />
        <title>Draft review · peptides.website</title>
        <style>{styles}</style>
      </head>
      <body>
        <header id="queue">
          <small>peptides.website · Local snapshot · {today} UTC</small>
          <h1>Draft review</h1>
          <p>Drafts in this file: {drafts.length}. Expand a record and follow its numbered references.
            Checkboxes are temporary. Only a person can publish a record after manual review.</p>
          <p>Source reminders appear {REMINDER_DAYS} days after access. Age alone does not establish a change.</p>
          <p>Unchecked disclosures: {entries.flatMap((e) => e.review.disclosures_not_checked).length}
            {" · "}Missing registry dates: {entries.filter((e) => !e.review.registered_on_recorded).length}
            {" · "}Archive candidates: {entries.flatMap((e) => e.candidates).length}
            {" · "}FDA reviews: {entries.flatMap((e) => e.letters).length}</p>
        </header>
        {!domain && <section aria-labelledby="backlog">
          <h2 id="backlog">First {MILESTONE} records · {published.length} published · {Math.max(0, MILESTONE - published.length)} remaining</h2>
          <p>Positions reflect this snapshot. Drafts with fewer validation issues appear first. Select a draft to jump to its checklist.</p>
          <ol className="backlog">
            {Array.from({ length: MILESTONE }, (_, i) => {
              const live = published[i];
              if (live) return <li key={i}>{live}<small>Published</small></li>;
              const entry = candidates[i - published.length];
              if (!entry) return <li key={i}>Open slot<small>Identify a domain</small></li>;
              const issues = entry.review.publication_validation_issues.length;
              return <li key={i}>
                <a href={`#draft-${entry.record.domain}`}>{entry.record.domain}</a>
                <small>{issues ? `Resolve validation issues (${issues})` : "Needs human review"}</small>
              </li>;
            })}
          </ol>
        </section>}
        {!domain && <fieldset>
          <legend>Filter by task · counts are drafts</legend>
          {filters.map(([id, label]) => {
            const count = entries.filter((e) => categories(e).includes(id)).length;
            return <label key={id}>
              <input type="radio" name="task" id={id} defaultChecked={id === "all"} disabled={!count} />
              {label} ({count})
            </label>;
          })}
        </fieldset>}
        <main>{entries.map((entry) => <Draft key={entry.record.domain} entry={entry} all={records} single={drafts.length === 1} />)}</main>
      </body>
    </html>,
  );
}
