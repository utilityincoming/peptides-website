"use client";

import Link from "next/link";
import { useState } from "react";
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
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<SiteStatus | "all">("all");
  const [sort, setSort] = useState<SortOrder>("domain");
  const query = normalizeQuery(input);
  const matches = selectRecords(records, { input, status, sort });

  function describeResults(): string {
    if (records.length === 0) return "No records published yet.";
    const noun = matches.length === 1 ? "record" : "records";
    const filters = `${query ? ` matching "${query}"` : ""}${status === "all" ? "" : ` with status ${STATUS_LABELS[status]}`}`;
    if (matches.length > 0) return `${matches.length} ${noun}${filters}`;
    return `No records${filters}. A missing record is not a clean bill of health.`;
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
      {records.length === 0 ? (
        <div role="status" className="mt-5 border-l-2 border-link bg-sheet px-4 py-4">
          <p className="font-semibold text-ink">No records published yet.</p>
          <p className="mt-1 text-sm text-muted">
            The register is being assembled. Published entries will document dated sources,
            with archive links where available.
          </p>
        </div>
      ) : (
        <p role="status" className="mt-4 text-muted">{describeResults()}</p>
      )}
      {matches.length > 0 && (
        <table className="mt-2 w-full border-collapse border-y border-rule-strong bg-sheet text-left">
          <caption className="sr-only">Site records</caption>
          <thead className="align-bottom text-sm text-muted">
            <tr className="border-b border-rule-strong">
              <th scope="col" className="px-2 py-1.5 font-medium">Domain</th>
              <th scope="col" className="px-2 py-1.5 font-medium">Status</th>
              <th scope="col" className="px-2 py-1.5 font-medium max-sm:hidden">Last checked</th>
              <th scope="col" className="px-2 py-1.5 font-medium max-sm:hidden">Registered</th>
              {DISCLOSURES.map((field) => (
                <th key={field} scope="col" className="px-2 py-1.5 font-medium max-lg:hidden">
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
                <td className="px-2 py-2 whitespace-nowrap max-sm:hidden">{record.last_checked ?? "Not yet"}</td>
                <td className="px-2 py-2 whitespace-nowrap max-sm:hidden">{record.registered_on ?? "Not recorded"}</td>
                {DISCLOSURES.map((field) => (
                  <td key={field} className="px-2 py-2 whitespace-nowrap max-lg:hidden">
                    {RESULT_LABELS[record.disclosures[field]]}
                  </td>
                ))}
              </tr>
              {record.latest_change && (
                <tr>
                  <td colSpan={4 + DISCLOSURES.length} className="px-2 pb-2 text-sm">
                    <span className="block max-w-3xl">
                      <span className="text-muted">Latest entry, {record.latest_change.date}:</span>{" "}
                      {record.latest_change.change}
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          ))}
        </table>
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
