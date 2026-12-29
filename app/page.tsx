import { DatasetMetadata } from "@/components/structured-data";
import Link from "next/link";
import { DISCLOSURE_LABELS, STATUS_LABELS } from "@/lib/labels";
import { datasetStats } from "@/lib/stats";
import { RecordSearch } from "@/components/record-search";
import { getRecords } from "@/lib/records";
import { pageMetadata, SITE_NAME } from "@/lib/site";
import { summarize } from "@/lib/summary";

export const metadata = pageMetadata({
  title: `${SITE_NAME}: records of websites that sell peptides`,
  description: "Status, domain history and disclosures of websites that sell peptides, with a dated source for each fact.",
  path: "/",
});

const milestone = 25;

export default function HomePage() {
  const records = getRecords();
  const stats = datasetStats(records);
  return (
    <>
      <DatasetMetadata />
      <section aria-labelledby="register-heading" className="register-intro">
        <div>
          <h1 id="register-heading" className="page-title">Peptide website records</h1>
          <p className="mt-3 max-w-[56ch] text-base text-muted sm:text-lg">
            Look up websites that sell peptides by domain. Each record covers site status, domain history and disclosures.
          </p>
        </div>
        <div className="milestone">
          <p className="font-semibold tabular-nums">
            {stats.count < milestone
              ? `${stats.count} of ${milestone} hand-checked records`
              : `${stats.count} hand-checked records`}
          </p>
          {stats.count < milestone && (
            <progress aria-label="Published records toward the first 25" value={stats.count} max={milestone}
              className="w-full accent-link" />
          )}
          <p className="text-sm leading-relaxed text-muted">
            A person checks each record against dated sources.{" "}
            <Link href="/methodology#reading">How to read a record</Link>
          </p>
        </div>
      </section>
      <section id="records" tabIndex={-1} aria-label="Record search" className="scroll-mt-4">
        <RecordSearch records={records.map(summarize)} />
      </section>
      <section aria-labelledby="dataset-heading" className="dataset mt-12 border-t-2 border-ink pt-6">
        <h2 id="dataset-heading" tabIndex={-1} className="section-title scroll-mt-4">Published dataset</h2>
        <p className="mt-1 text-sm text-muted">
          {stats.count} published {stats.count === 1 ? "record" : "records"} in the full dataset. Search filters do not change these counts.
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-6 text-sm">
          <a className="py-3 font-semibold" href="/dataset.json" download>Download published records (JSON)</a>
          <Link className="py-3" href="/dataset">Dataset guide and schema</Link>
          <a className="py-3" href="#records">Back to records</a>
        </div>
        <div className="mt-6 grid gap-7 sm:grid-cols-2 sm:gap-12">
          <div>
            <h3 className="border-b border-rule-strong pb-2 font-semibold">Last recorded status</h3>
            <dl>
              {stats.statuses.map(({ status, total }) => (
                <div key={status} className="flex justify-between border-b border-rule py-2">
                  <dt>{STATUS_LABELS[status]}</dt><dd className="font-mono">{total}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h3 className="border-b border-rule-strong pb-2 font-semibold">Disclosures marked “Found”</h3>
            <dl>
              {stats.disclosures.map(({ field, found, percent }) => (
                <div key={field} className="flex justify-between gap-2 border-b border-rule py-2">
                  <dt>{DISCLOSURE_LABELS[field]}</dt>
                  <dd className="tabular-nums">{percent === null ? "—" : `${found} of ${stats.count} (${percent}%)`}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-sm text-muted">
              {stats.count ? "Percentages include all published records, including those marked “Not checked”." :
                "Percentages appear with the first published record."}
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
