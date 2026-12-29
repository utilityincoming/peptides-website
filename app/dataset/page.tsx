import { DatasetMetadata } from "@/components/structured-data";
import Link from "next/link";
import { GuideLayout } from "@/components/guide-layout";
import { publishedDataset, serializeDataset } from "@/lib/dataset";
import { pageMetadata, SITE_URL } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Published dataset and JSON Schema",
  description: "Download the published register and its JSON Schema. Read how dates, disclosures and source IDs are recorded.",
  path: "/dataset",
});

export default function DatasetPage() {
  const dataset = publishedDataset();
  const bytes = Buffer.byteLength(serializeDataset(dataset), "utf8");
  const sources = dataset.records.reduce((total, record) => total + record.sources.length, 0);

  return (
    <GuideLayout
      title="Published dataset"
      intro="The download includes every published record with its dated observations, history and sources. Search filters have no effect on the file."
      sections={[
        {
          id: "download",
          title: "Download the register",
          content: (
            <>
              <DatasetMetadata />
              <div className="notice">
                <p className="font-semibold tabular-nums">
                  {dataset.count} published {dataset.count === 1 ? "record" : "records"}
                  {" · "}{sources} source {sources === 1 ? "entry" : "entries"}
                </p>
                <a href="/dataset.json" download className="issue-link">Download records (JSON)</a>
                <p className="text-sm text-muted">
                  UTF-8 · {bytes.toLocaleString("en-US")} bytes · Schema version {dataset.schema_version}
                </p>
              </div>
              <p>Drafts are excluded. Source entries are counted within each record, so a URL can appear more than once.</p>
              <p><Link href="/#dataset-heading">View status and disclosure counts</Link></p>
            </>
          ),
        },
        {
          id: "format",
          title: "File structure",
          content: (
            <>
              <dl>
                <div><dt><code>schema_version</code></dt><dd>Version of the file format. Check this before importing a snapshot.</dd></div>
                <div><dt><code>count</code></dt><dd>Number of items in the records array.</dd></div>
                <div><dt><code>records</code></dt><dd>One object per published domain, sorted by domain. The array can be empty.</dd></div>
              </dl>
              <p>Dates use YYYY-MM-DD. A site&rsquo;s own founding claim in <code>claimed_since</code> can also
                give just the year or the year and month. Leave missing dates as <code>null</code>.</p>
            </>
          ),
        },
        {
          id: "evidence",
          title: "Follow a citation",
          content: (
            <>
              <ol>
                <li>Choose one record. For its status, read the IDs in <code>fact_sources.status</code>.</li>
                <li>Match each ID to <code>id</code> in that same record&rsquo;s <code>sources</code> array.
                  IDs can repeat across records.</li>
                <li>Read the URL and <code>accessed_on</code> alongside the observation date.
                  Check <code>archive_url</code> and <code>archive_note</code> for archive details.</li>
              </ol>
              <p>Disclosures, public actions, similar names and history entries carry their own <code>source_ids</code>.
                A disclosure marked <code>not_found</code> applies only to the pages checked on <code>checked_on</code>.
                A value of <code>not_checked</code> records no check.</p>
              <p><Link href="/methodology#reading">How to read a record</Link>{" · "}
                <Link href="/corrections">Request a correction</Link></p>
            </>
          ),
        },
        {
          id: "schema",
          title: "Machine-readable schema",
          content: (
            <>
              <p>The JSON Schema describes the structure of the published file. It checks types and required fields.
                Check the count against the array length and resolve source IDs within each record separately.
                Structural validation cannot confirm the observations.</p>
              <a className="issue-link" href="/dataset.schema.json" download="dataset.schema.json">
                Download JSON Schema (2020-12)
              </a>
              <dl>
                <div><dt>Data URL</dt><dd><code>{SITE_URL}/dataset.json</code></dd></div>
                <div><dt>Schema URL</dt><dd><code>{SITE_URL}/dataset.schema.json</code></dd></div>
              </dl>
            </>
          ),
        },
      ]}
    />
  );
}
