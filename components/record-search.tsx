"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { DISCLOSURE_LABELS, RESULT_LABELS, STATUS_LABELS } from "@/lib/labels";
import type { SiteStatus } from "@/lib/schema";
import { normalizeQuery } from "@/lib/search";
import { selectRecords, SORT_LABELS, type RecordSummary, type SortOrder } from "@/lib/summary";
import { INITIAL_FILTERS, useRecordSearch } from "./search-state";
import { StatusLabel } from "./status-label";

// Listed here, not imported from lib/schema, so the validation library stays out of the browser bundle.
const STATUSES = Object.keys(STATUS_LABELS) as SiteStatus[];
const DISCLOSURES = Object.keys(DISCLOSURE_LABELS) as (keyof typeof DISCLOSURE_LABELS)[];

const CONTROL = "h-12 min-w-0 w-full rounded-[3px] border border-rule-strong bg-sheet px-3 py-2.5 text-base text-ink placeholder:text-muted";

export function RecordSearch({ records }: { records: RecordSummary[] }) {
  const [expanded, setExpanded] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLParagraphElement>(null);
  const { filters, update } = useRecordSearch();
  const { input, status, sort } = filters;
  const query = normalizeQuery(input);
  const domains = selectRecords(records, { input, status: "all", sort });
  const counts = new Map<SiteStatus, number>();
  for (const record of domains) counts.set(record.status, (counts.get(record.status) ?? 0) + 1);
  const matches = status === "all" ? domains : domains.filter((record) => record.status === status);
  const adjusted = status !== "all" || sort !== "domain";
  const changed = input !== "" || adjusted;

  function describeResults(): string {
    const description = `${query ? ` matching "${query}"` : ""}${status === "all" ? "" : ` with status ${STATUS_LABELS[status]}`}`;
    if (!query && status === "all") return `${records.length} ${records.length === 1 ? "record" : "records"}`;
    if (matches.length > 0) return `${matches.length} of ${records.length} ${records.length === 1 ? "record" : "records"}${description}`;
    return `No records${description}.`;
  }

  if (!records.length) {
    return (
      <div role="status" className="mt-5 border-l-2 border-link bg-sheet p-4">
        <p className="font-semibold">No records published yet.</p>
        <p className="mt-1 text-sm">Search will be available with the first published record.</p>
        <Link href="/methodology" className="text-sm">Read the editorial rules</Link>
      </div>
    );
  }

  return (
    <>
      <noscript>
        <style>{".register-search { display: none }"}</style>
        <p className="mt-5 text-sm">Search and sorting require JavaScript. All records are listed below.</p>
      </noscript>
      <form
        role="search"
        aria-label="Filter records"
        onSubmit={(event) => {
          event.preventDefault();
          results.current?.focus();
        }}
        className="register-search"
      >
        <div className="min-w-0">
          <label htmlFor="domain-search" className="mb-1.5 block text-sm font-semibold">
            Find a record
          </label>
          <input
            ref={search}
            id="domain-search"
            type="search"
            value={input}
            onChange={(event) => update({ input: event.target.value })}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            inputMode="url"
            enterKeyHint="search"
            aria-describedby="search-hint"
            placeholder="Domain or URL"
            className={`${CONTROL} font-mono placeholder:text-muted`}
          />
          <p id="search-hint" className="mt-1.5 text-sm text-muted">
            Search stays in this browser.
          </p>
        </div>
        <button type="button" className="filter-toggle" aria-controls="record-options"
          aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          <span>Status and sort
            {status !== "all" && ` · ${STATUS_LABELS[status]}`}
            {sort !== "domain" && ` · ${SORT_LABELS[sort]}`}
          </span>
          <span aria-hidden="true">{expanded ? "−" : "+"}</span>
        </button>
        <div id="record-options" className="record-options" data-expanded={expanded}>
          <div>
            <label htmlFor="status-filter" className="mb-1.5 block text-sm font-semibold">
              Status
            </label>
            <select
              id="status-filter"
              value={status}
              onChange={(event) => update({ status: event.target.value as SiteStatus | "all" })}
              className={CONTROL}
            >
              <option value="all">All ({domains.length})</option>
              {STATUSES.map((value) => (
                <option key={value} value={value}>{STATUS_LABELS[value]} ({counts.get(value) ?? 0})</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="sort-order" className="mb-1.5 block text-sm font-semibold">
              Sort by
            </label>
            <select
              id="sort-order"
              value={sort}
              onChange={(event) => update({ sort: event.target.value as SortOrder })}
              className={CONTROL}
            >
              {(Object.keys(SORT_LABELS) as SortOrder[]).map((value) => (
                <option key={value} value={value}>{SORT_LABELS[value]}</option>
              ))}
            </select>
          </div>
        </div>
        <button type="submit" className="sr-only focus:not-sr-only focus:min-h-11 focus:font-semibold">
          Skip to results
        </button>
      </form>
      <div className="mt-2 flex min-h-11 flex-wrap items-center justify-between gap-x-4 text-sm">
        <p ref={results} tabIndex={-1} role="status" aria-atomic="true" className="min-w-0 wrap-anywhere font-semibold text-muted">{describeResults()}</p>
        <div className="flex flex-wrap items-center gap-x-5">
          {changed && (
            <button type="button" className="min-h-11 cursor-pointer font-semibold text-link underline"
              onClick={() => { update(INITIAL_FILTERS); search.current?.focus(); }}>
              Reset search and sort
            </button>
          )}
          <a className="py-3" href="#dataset-heading">Dataset summary</a>
        </div>
      </div>
      {matches.length === 0 && (
        <div className="mt-2 border-l-2 border-link bg-sheet p-4">
          {domains.length > 0 ? (
            <button type="button" className="min-h-11 cursor-pointer font-semibold text-link underline"
              onClick={() => { update({ status: "all" }); search.current?.focus(); }}>
              Show all statuses for this search ({domains.length})
            </button>
          ) : (
            <p>Try a shorter domain. The register is incomplete.{" "}
              <Link href="/corrections#proposal">Propose a new record</Link>
            </p>
          )}
        </div>
      )}
      {matches.length > 0 && (
        <>
          <div className="mt-2">
            <table role="table" className="register-table">
              <caption className="sr-only">Site records</caption>
              <thead role="rowgroup" className="align-bottom text-sm text-muted">
                <tr role="row" className="border-b border-rule-strong">
                  <th role="columnheader" scope="col" className="px-2 py-1.5 font-medium">Domain</th>
                  <th role="columnheader" scope="col" className="px-2 py-1.5 font-medium">Status</th>
                  <th role="columnheader" scope="col" className="px-2 py-1.5 font-medium">Last checked</th>
                  <th role="columnheader" scope="col" className="px-2 py-1.5 font-medium">Registered</th>
                  {DISCLOSURES.map((field) => (
                    <th role="columnheader" key={field} scope="col" className="px-2 py-1.5 font-medium">
                      {DISCLOSURE_LABELS[field]}
                    </th>
                  ))}
                </tr>
              </thead>
              {matches.map((record) => (
                <tbody role="rowgroup" key={record.domain} className="border-b border-rule align-top last:border-0">
                  <tr role="row">
                    <th role="rowheader" scope="row" className="px-2 py-2 font-normal">
                      <span className="record-domain">{record.domain}</span>
                      <div className="record-links">
                        <Link prefetch={false} href={`/site/${record.domain}`} aria-label={`Open record for ${record.domain}`}>
                          Open record
                        </Link>
                        <Link prefetch={false} href={`/site/${record.domain}#sources`}
                          aria-label={`${record.source_count} ${record.source_count === 1 ? "source" : "sources"} for ${record.domain}`}>
                          {record.source_count} {record.source_count === 1 ? "source" : "sources"}
                        </Link>
                        <Link prefetch={false} href={`/site/${record.domain}#history`} aria-label={`History for ${record.domain}`}>
                          History
                        </Link>
                      </div>
                      {record.affiliated && <span className="block text-sm">Affiliated with this project&apos;s operator</span>}
                      {record.draft && <span className="block text-sm">Draft, not published</span>}
                    </th>
                    <td role="cell" className="px-2 py-2"><span className="mobile-label" aria-hidden="true">Status</span><StatusLabel status={record.status} /></td>
                    <td role="cell" className="px-2 py-2 whitespace-nowrap"><span className="mobile-label" aria-hidden="true">Last checked</span>{record.last_checked ?? "Not yet"}</td>
                    <td role="cell" className="px-2 py-2 whitespace-nowrap"><span className="mobile-label" aria-hidden="true">Registered</span>{record.registered_on ?? "Not recorded"}</td>
                    {DISCLOSURES.map((field) => (
                      <td role="cell" key={field} className="px-2 py-2 text-sm">
                        <span className="mobile-label" aria-hidden="true">{DISCLOSURE_LABELS[field]}</span>
                        {RESULT_LABELS[record.disclosures[field]]}
                        {record.checked_on[field] && (
                          <span className="block text-[0.8125rem] leading-snug text-muted">
                            on the pages checked as of{" "}
                            <time className="whitespace-nowrap" dateTime={record.checked_on[field]}>{record.checked_on[field]}</time>
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  {record.latest_change && (
                    <tr role="row">
                      <td role="cell" colSpan={4 + DISCLOSURES.length} className="px-2 pb-2 text-sm">
                        <span className="register-history">
                          <span className="text-muted">Latest entry <time dateTime={record.latest_change.date}>{record.latest_change.date}</time></span>
                          <span>{record.latest_change.change}</span>
                        </span>
                      </td>
                    </tr>
                  )}
                </tbody>
              ))}
            </table>
          </div>
        </>
      )}
      {matches.length > 0 && (
        <p className="mt-4 max-w-[80ch] text-sm leading-relaxed text-muted">
          Status says whether the site is reachable, not whether it is selling. Disclosures say whether the site names
          each item, not whether the claim was checked. Open a record for dates and sources.
        </p>
      )}
    </>
  );
}
