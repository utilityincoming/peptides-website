import Link from "next/link";
import { DISCLOSURE_LABELS, STATUS_LABELS } from "@/lib/labels";
import { datasetStats } from "@/lib/stats";
import { RecordSearch } from "@/components/record-search";
import { getRecords } from "@/lib/records";
import { pageMetadata, SITE_NAME, SITE_URL } from "@/lib/site";
import { summarize } from "@/lib/summary";

export const metadata = pageMetadata({
  title: `${SITE_NAME}: records of websites that sell peptides`,
  description: "Status, domain history and disclosures of websites that sell peptides, with a dated source for each fact.",
  path: "/",
});

const milestone = 25;
const dataset = {
  "@context": "https://schema.org",
  "@type": "Dataset",
  name: "Peptide website records",
  description: metadata.description,
  url: SITE_URL + "/dataset.json",
  subjectOf: SITE_URL + "/dataset",
  distribution: {
    "@type": "DataDownload",
    encodingFormat: "application/json",
    contentUrl: SITE_URL + "/dataset.json",
  },
};

export default function HomePage() {
  const records = getRecords();
  const stats = datasetStats(records);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dataset).replace(/</g, "\\u003c") }} />
      <section aria-labelledby="register-heading" className="register-intro">
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-link">
            Public domain records
          </p>
          <h1 id="register-heading" className="page-title">
            Peptide website records
          </h1>
          <p className="mt-3 max-w-3xl text-base text-muted sm:text-lg">
            A public, sourced record of websites that sell peptides.
          </p>
        </div>
        {stats.count < milestone && (
          <div className="milestone">
            <div className="grid gap-2">
              <p className="font-semibold tabular-nums">{stats.count} of {milestone} hand-checked records</p>
              <progress aria-label="Published records toward the first 25" value={stats.count} max={milestone}
                className="w-full accent-link" />
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              A person checks each record before publication. Each observation cites the pages checked and the date.
              {" "}<Link href="/methodology">How records are made</Link>
            </p>
          </div>
        )}
      </section>
      <section id="records" tabIndex={-1} aria-label="Record search" className="scroll-mt-4">
        <RecordSearch records={records.map(summarize)} />
      </section>
      <section aria-labelledby="dataset-heading" className="dataset mt-12 border-t border-rule-strong pt-6">
        <h2 id="dataset-heading" tabIndex={-1} className="section-title scroll-mt-4">Published dataset</h2>
        <p className="mt-1 text-sm text-muted">
          {stats.count} published {stats.count === 1 ? "record" : "records"} in the full dataset. Search filters do not change these counts.
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-6 text-sm">
          <a className="py-3 font-semibold" href="/dataset.json" download>Download published records (JSON)</a>
          <Link className="py-3" href="/dataset">Dataset guide and schema</Link>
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
