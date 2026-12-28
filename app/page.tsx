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
      <h1>A public, sourced record of websites that sell peptides.</h1>
      <RecordSearch records={getRecords().map(summarize)} />
    </>
  );
}
