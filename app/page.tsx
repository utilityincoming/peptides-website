import { RecordSearch } from "@/components/record-search";
import { getRecords } from "@/lib/records";
import { pageMetadata, SITE_NAME } from "@/lib/site";
import { summarize } from "@/lib/summary";

export const metadata = pageMetadata({
  title: `${SITE_NAME}: records of websites that sell peptides`,
  description: "Status, domain history and disclosures of websites that sell peptides, with a dated source for each fact.",
  path: "/",
});

export default function HomePage() {
  return (
    <>
      <section aria-labelledby="register-heading">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-link">
          Public domain records
        </p>
        <h1 id="register-heading" className="max-w-4xl text-3xl font-bold tracking-tight sm:text-5xl">
          Peptide website records
        </h1>
        <p className="mt-3 max-w-3xl text-base text-muted sm:text-lg">
          A public, sourced record of websites that sell peptides.
        </p>
        <div
          aria-label="Editorial scope"
          className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-y border-rule py-3 text-xs font-medium uppercase tracking-[0.12em] text-muted"
        >
          <span>Domain history</span>
          <span>Dated sources</span>
          <span>Public corrections</span>
        </div>
      </section>
      <RecordSearch records={getRecords().map(summarize)} />
    </>
  );
}
