"use client";

import Link from "next/link";
import { useState } from "react";
import type { SiteRecord } from "@/lib/schema";
import { normalizeQuery } from "@/lib/search";
import { StatusLabel } from "./status-label";

export type RecordSummary = Pick<SiteRecord, "domain" | "draft" | "status" | "last_checked" | "registered_on"> & {
  affiliated: boolean;
};

export function RecordSearch({ records }: { records: RecordSummary[] }) {
  const [input, setInput] = useState("");
  const query = normalizeQuery(input);
  const matches = records.filter((record) => record.domain.includes(query));

  return (
    <>
      <form role="search" onSubmit={(event) => event.preventDefault()} className="mt-5 max-w-md">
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
          className="w-full border border-rule-strong bg-sheet px-3 py-2 font-mono text-base placeholder:text-muted"
        />
      </form>
      <p role="status" className="mt-3 text-muted">
        {query && matches.length === 0
          ? `No record for "${query}". A missing record is not a clean bill of health.`
          : records.length === 0
            ? "No records published yet."
            : `${matches.length} ${matches.length === 1 ? "record" : "records"}${query ? ` matching "${query}"` : ""}`}
      </p>
      {matches.length > 0 && (
        <table className="mt-2 w-full border-collapse border-y border-rule-strong bg-sheet text-left">
          <caption className="sr-only">Site records in alphabetical order</caption>
          <thead className="text-sm text-muted">
            <tr className="border-b border-rule-strong">
              <th scope="col" className="px-2 py-1.5 font-medium">Domain</th>
              <th scope="col" className="px-2 py-1.5 font-medium">Status</th>
              <th scope="col" className="px-2 py-1.5 font-medium">Last checked</th>
              <th scope="col" className="px-2 py-1.5 font-medium max-sm:hidden">Registered</th>
            </tr>
          </thead>
          <tbody>
            {matches.map((record) => (
              <tr key={record.domain} className="border-b border-rule align-top last:border-0">
                <th scope="row" className="px-2 py-1.5 font-normal">
                  <Link href={`/site/${record.domain}`} className="font-mono wrap-anywhere">
                    {record.domain}
                  </Link>
                  {record.affiliated && <span className="block text-sm">Affiliated with this project&apos;s operator</span>}
                  {record.draft && <span className="block text-sm">Draft, not published</span>}
                </th>
                <td className="px-2 py-1.5"><StatusLabel status={record.status} /></td>
                <td className="px-2 py-1.5">{record.last_checked ?? "Not yet"}</td>
                <td className="px-2 py-1.5 max-sm:hidden">{record.registered_on ?? "Not recorded"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
