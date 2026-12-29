import type { SiteRecord } from "@/lib/schema";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const datasetId = SITE_URL + "/dataset#register";

function JsonLd({ value }: { value: Record<string, unknown> }) {
  const json = JSON.stringify({ "@context": "https://schema.org", ...value }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export function DatasetMetadata() {
  return (
    <JsonLd value={{
      "@type": "Dataset",
      "@id": datasetId,
      name: "Peptide website records",
      description: "Published website records with dated observations, domain history, disclosures and sources.",
      url: SITE_URL + "/dataset",
      distribution: {
        "@type": "DataDownload",
        encodingFormat: "application/json",
        contentUrl: SITE_URL + "/dataset.json",
      },
    }} />
  );
}

export function RecordMetadata({ record }: { record: Pick<SiteRecord, "domain" | "draft"> }) {
  if (record.draft) return null;
  const url = SITE_URL + "/site/" + record.domain;
  return (
    <JsonLd value={{
      "@type": "WebPage",
      "@id": url + "#record",
      url,
      name: record.domain + ": status, domain history and disclosures",
      isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL + "/" },
      relatedLink: SITE_URL + "/dataset",
    }} />
  );
}
