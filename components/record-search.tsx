"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { DISCLOSURE_LABELS, RESULT_LABELS, STATUS_LABELS } from "@/lib/labels";
import type { SiteStatus } from "@/lib/schema";
import { normalizeQuery } from "@/lib/search";
import { selectRecords, SORT_LABELS, type RecordSummary, type SortOrder } from "@/lib/summary";
import { StatusLabel } from "./status-label";

// Listed here, not imported from lib/schema, so the validation library stays out of the browser bundle.
const STATUSES = Object.keys(STATUS_LABELS) as SiteStatus[];
const DISCLOSURES = Object.keys(DISCLOSURE_LABELS) as (keyof typeof DISCLOSURE_LABELS)[];

const CONTROL = "w-full rounded-[3px] border border-rule-strong bg-sheet px-3 py-2.5 text-base text-ink placeholder:text-muted";

export function RecordSearch({ records }: { records: RecordSummary[] }) {
  const search = useRef<HTMLInputElement>(null);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<SiteStatus | "all">("all");
  const [sort, setSort] = useState<SortOrder>("domain");
  const query = normalizeQuery(input);
  const matches = selectRecords(records, { input, status, sort });

  function describeResults(): string {
    const noun = matches.length === 1 ? "record" : "records";
    const filters = `${query ? ` matching "${query}"` : ""}${status === "all" ? "" : ` with status ${STATUS_LABELS[status]}`}`;
    if (matches.length > 0) return `${matches.length} ${noun}${filters}`;
    return `No records${filters}.`;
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
      <form
        role="search"
        onSubmit={(event) => event.preventDefault()}
        className="mt-6 grid grid-cols-2 gap-4 rounded-[4px] border border-rule bg-sheet p-4 sm:p-5 md:grid-cols-[2fr_1fr_1.4fr]"
      >
        <div className="max-md:col-span-2">
          <label htmlFor="domain-search" className="mb-1 block font-semibold">
            Search by domain
          </label>
          <input
            ref={search}
            id="domain-search"
            type="search"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            inputMode="url"
            placeholder="example.com"
            className={`${CONTROL} font-mono placeholder:text-muted`}
          />
        </div>
        <div>
          <label htmlFor="status-filter" className="mb-1 block font-semibold">
            Status
          </label>
          <select
            id="status-filter"
            value={status}
            onChange={(event) => setStatus(event.target.value as SiteStatus | "all")}
            className={CONTROL}
          >
            <option value="all">All</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>{STATUS_LABELS[value]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="sort-order" className="mb-1 block font-semibold">
            Sort by
          </label>
          <select
            id="sort-order"
            value={sort}
            onChange={(event) => setSort(event.target.value as SortOrder)}
            className={CONTROL}
          >
            {(Object.keys(SORT_LABELS) as SortOrder[]).map((value) => (
              <option key={value} value={value}>{SORT_LABELS[value]}</option>
            ))}
          </select>
        </div>
      </form>
      <p role="status" className="mt-4 wrap-anywhere text-muted">{describeResults()}</p>
      {matches.length === 0 && (
        <div className="mt-2 border-l-2 border-link bg-sheet p-4">
          <p>Try part of a domain or choose a different status. The register is incomplete.</p>
          <button type="button" className="mt-2 cursor-pointer py-2 font-semibold text-link underline"
            onClick={() => { setInput(""); setStatus("all"); search.current?.focus(); }}>
            Clear search and status
          </button>
        </div>
      )}
      {matches.length > 0 && (
        <>
          <p className="mt-2 text-sm text-muted lg:hidden">Scroll across the table for dates and disclosures.</p>
          <div role="region" aria-label="Site records" tabIndex={0} className="mt-2 max-w-full overflow-x-auto">
            <table className="w-full min-w-[64rem] border-collapse border-y border-rule-strong bg-sheet text-left">
              <caption className="sr-only">Site records</caption>
              <thead className="align-bottom text-sm text-muted">
                <tr className="border-b border-rule-strong">
                  <th scope="col" className="px-2 py-1.5 font-medium">Domain</th>
                  <th scope="col" className="px-2 py-1.5 font-medium">Status</th>
                  <th scope="col" className="px-2 py-1.5 font-medium">Last checked</th>
                  <th scope="col" className="px-2 py-1.5 font-medium">Registered</th>
                  {DISCLOSURES.map((field) => (
                    <th key={field} scope="col" className="px-2 py-1.5 font-medium">
                      {DISCLOSURE_LABELS[field]}
                    </th>
                  ))}
                </tr>
              </thead>
              {matches.map((record) => (
                <tbody key={record.domain} className="border-b border-rule align-top last:border-0">
                  <tr>
                    <th scope="row" className="px-2 py-2 font-normal">
                      <Link href={`/site/${record.domain}`} className="font-mono wrap-anywhere max-sm:text-[0.8125rem]">
                        {record.domain}
                      </Link>
                      {record.affiliated && <span className="block text-sm">Affiliated with this project&apos;s operator</span>}
                      {record.draft && <span className="block text-sm">Draft, not published</span>}
                    </th>
                    <td className="px-2 py-2"><StatusLabel status={record.status} /></td>
                    <td className="px-2 py-2 whitespace-nowrap">{record.last_checked ?? "Not yet"}</td>
                    <td className="px-2 py-2 whitespace-nowrap">{record.registered_on ?? "Not recorded"}</td>
                    {DISCLOSURES.map((field) => (
                      <td key={field} className="px-2 py-2 text-sm">
                        {RESULT_LABELS[record.disclosures[field]]}
                        {record.checked_on[field] && (
                          <span className="block text-xs text-muted">
                            on the pages checked as of{" "}
                            <time className="whitespace-nowrap" dateTime={record.checked_on[field]}>{record.checked_on[field]}</time>
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  {record.latest_change && (
                    <tr>
                      <td colSpan={4 + DISCLOSURES.length} className="px-2 pb-2 text-sm">
                        <span className="block max-w-[min(80vw,48rem)] wrap-anywhere">
                          <span className="text-muted">Latest entry, {record.latest_change.date}:</span>{" "}
                          {record.latest_change.change}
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
        <p className="mt-2 text-sm text-muted">
          Status says whether the site is reachable, not whether it is selling. Disclosures say whether the site names
          each item, not whether the claim was checked. Open a record for dates and sources.
        </p>
      )}
    </>
  );
}
