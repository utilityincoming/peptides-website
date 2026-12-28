import { RecordSearch } from "@/components/record-search";
import { getRecords } from "@/lib/records";
import { pageMetadata, SITE_NAME } from "@/lib/site";

export const metadata = pageMetadata({
  title: `${SITE_NAME}: records of websites that sell peptides`,
  description: "Status, domain history and disclosures of websites that sell peptides, with a dated source for each fact.",
  path: "/",
});

export default function HomePage() {
  const summaries = getRecords().map((record) => ({
    domain: record.domain,
    draft: record.draft,
    status: record.status,
    last_checked: record.last_checked,
    registered_on: record.registered_on,
    affiliated: record.affiliation !== null,
  }));

  return (
    <>
      <h1>A public, sourced record of websites that sell peptides.</h1>
      <RecordSearch records={summaries} />
    </>
  );
}
