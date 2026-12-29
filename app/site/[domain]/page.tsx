import { RecordMetadata } from "@/components/structured-data";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SourceRefs } from "@/components/source-refs";
import { StatusLabel } from "@/components/status-label";
import { DISCLOSURE_LABELS } from "@/lib/labels";
import { isListedHost } from "@/lib/links";
import { getRecord, getRecords } from "@/lib/records";
import { DISCLOSURE_FIELDS, type Disclosure, type SiteRecord, type Source } from "@/lib/schema";
import { pageMetadata, SITE_URL } from "@/lib/site";

/** Only the listed records exist; every other domain is a 404. */
export const dynamicParams = false;

type Props = { params: Promise<{ domain: string }> };

export function generateStaticParams() {
  return getRecords().map(({ domain }) => ({ domain }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { domain } = await params;
  const record = getRecord(domain);
  if (!record) notFound();
  const metadata = pageMetadata({
    title: `${domain}: status, domain history and disclosures`,
    description: `Dated, sourced record of ${domain}: site status, domain registration date, stated founding date, disclosures and published regulatory actions.`,
    path: `/site/${domain}`,
    draft: record.draft,
  });
  if (record.draft) return metadata;
  const image = {
    url: SITE_URL + "/share/" + domain,
    width: 1200, height: 630, type: "image/png",
    alt: "Website record for " + domain + " · Last checked " + record.last_checked,
  };
  return {
    ...metadata,
    openGraph: { ...metadata.openGraph, images: [image] },
    twitter: { card: "summary_large_image", images: [image] },
  };
}

function describeDisclosure({ result, checked_on }: Disclosure): string {
  if (result === "not_checked") return "Not checked";
  return result === "found" ? `Found on the site as of ${checked_on}` : `Not found on the pages checked as of ${checked_on}`;
}

const SECTIONS = [
  ["status", "Status"],
  ["domain-dates", "Domain dates"],
  ["disclosures", "Disclosures on the site"],
  ["public-actions", "Public actions"],
  ["similar-names", "Similar names"],
  ["history", "History"],
  ["sources", "Sources"],
] as const;

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-8">
      <h2 id={id} tabIndex={-1} className="section-title scroll-mt-4 border-b border-rule-strong pb-3">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-4 gap-y-1 border-b border-rule py-3 sm:grid-cols-[minmax(8.5rem,1fr)_minmax(0,2fr)]">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 wrap-anywhere">{children}</dd>
    </div>
  );
}

function None({ children }: { children: ReactNode }) {
  return <p className="border-b border-rule py-3 text-muted">{children}</p>;
}

const SOURCE_KIND: Record<Source["kind"], string> = {
  regulator: "Regulator",
  court: "Court",
  official: "Official source",
  other: "Other source",
};

// Preserve file order for entries on the same day. Earlier dates do not affect these links.
function historyAnchors(history: SiteRecord["history"]) {
  const counts = new Map<string, number>();
  return history.map(({ date }) => {
    const occurrence = (counts.get(date) ?? 0) + 1;
    counts.set(date, occurrence);
    return `entry-${date}-${occurrence}`;
  });
}

function citationLocations(record: SiteRecord) {
  const location = (field: string, label: string, ids: string[]) => ({ field, label, ids });
  const facts = record.fact_sources;
  return [
    location("status", "Status", facts.status),
    ...(record.redirects_to ? [location("redirects_to", "Redirects to", facts.redirects_to)] : []),
    location("last_checked", "Last checked", facts.last_checked),
    location("last_seen_online", "Last seen online", facts.last_seen_online),
    location("registered_on", "Domain registered on", facts.registered_on),
    location("claimed_since", "Site says it dates from", facts.claimed_since),
    ...DISCLOSURE_FIELDS.map((field) => location(field, DISCLOSURE_LABELS[field], record.disclosures[field].source_ids)),
    ...record.public_actions.map((a, i) => location("action-" + i, "Public action " + (i + 1), a.source_ids)),
    ...record.similar_names.map((entry, i) => location("similar-" + i, "Similar name " + (i + 1), entry.source_ids)),
    ...record.history.map((entry, i) => location("history-" + i, `History entry ${i + 1} · ${entry.date}`, entry.source_ids)),
  ];
}

function SourceIndex({ sources }: { sources: Source[] }) {
  return (
    <nav aria-label="Source index" className="source-index mt-4 border-y border-rule-strong text-sm">
      {sources.map((source, i) => (
        <div key={source.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 border-b border-rule py-1 last:border-0 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto]">
          <a href={`#source-${i + 1}`} className="row-span-2 py-3 font-mono font-semibold sm:row-span-1"
            aria-label={`Source ${i + 1}, ${new URL(source.url).hostname}`}>[{i + 1}]</a>
          <span className="wrap-anywhere font-medium">{new URL(source.url).hostname}</span>
          <span className="text-muted">Accessed <time dateTime={source.accessed_on}>{source.accessed_on}</time></span>
          {(source.archive_url || source.archive_note) && (
            <a href={`#archive-${i + 1}`} className="col-start-2 justify-self-start py-2 sm:col-start-auto">
              {source.archive_url ? "Archived copy" : "Archive note"}
              <span className="sr-only"> for source {i + 1}</span>
            </a>
          )}
        </div>
      ))}
    </nav>
  );
}

function SourceEntry({ source, number, record, locations }: {
  source: Source; number: number; record: SiteRecord; locations: ReturnType<typeof citationLocations>;
}) {
  const uses = locations.filter(({ ids }) => ids.includes(source.id));
  return (
    <li id={`source-${number}`} tabIndex={-1}
        className="source-entry grid scroll-mt-5 grid-cols-[2rem_minmax(0,1fr)] border-b border-rule px-3 py-5 sm:grid-cols-[3rem_minmax(0,1fr)]">
      <span className="font-mono text-sm font-semibold leading-6 text-link">[{number}]</span>
      <div className="min-w-0 wrap-anywhere">
        <p className="mb-1 text-sm font-medium text-muted">{SOURCE_KIND[source.kind]}</p>
        {isListedHost(source.url, record) ? (
          <span>{source.url}</span>
        ) : (
          <a href={source.url} rel="nofollow noopener noreferrer">{source.url}</a>
        )}
        <p className="text-sm text-muted">
          Accessed <time dateTime={source.accessed_on} className="font-mono">{source.accessed_on}</time>
        </p>
        {(source.archive_url || source.archive_note) && (
          <div id={`archive-${number}`} tabIndex={-1} role="group" aria-label={`Archive for source ${number}`}
            className="source-archive mt-3 border-l-2 border-rule-strong bg-sheet px-3 py-3 text-sm leading-relaxed">
            {source.archive_url && (
              isListedHost(source.archive_url, record) ? (
                <p>Archived copy: {source.archive_url}</p>
              ) : (
                <p><a href={source.archive_url} rel="nofollow noopener noreferrer" className="archive-link font-semibold">
                  Archived copy of source [{number}] · {new URL(source.archive_url).hostname}
                </a></p>
              )
            )}
            {source.archive_note && (
              <p><span className="font-medium">Archive note</span> · {source.archive_note}</p>
            )}
          </div>
        )}
        {uses.length > 0 && (
          <div className="source-return text-sm">
            <span className="font-semibold text-muted">Cited in</span>
            {uses.map(({ field, label }) => (
              <a key={field} href={`#cite-${field}-${number}`} aria-label={`${label}, return to citation ${number}`}>{label}</a>
            ))}
          </div>
        )}
      </div>
    </li>
  );
}

export default async function SitePage({ params }: Props) {
  const { domain } = await params;
  const record = getRecord(domain);
  if (!record) notFound();

  const historyIds = historyAnchors(record.history);
  const latestId = historyIds.at(-1);
  const order = record.sources.map((source) => source.id);
  const locations = citationLocations(record);
  const refs = (field: string) => {
    const citation = locations.find((entry) => entry.field === field);
    if (!citation) throw new Error("Unknown citation field: " + field);
    return <SourceRefs field={field} label={citation.label} ids={citation.ids} order={order} />;
  };

  return (
    <article className="site-record min-w-0">
      <RecordMetadata record={record} />
      <header>
        <Link href="/#records" className="inline-flex min-h-11 items-center text-sm">Back to record search</Link>
        <h1 id="record-heading" tabIndex={-1} className="mt-2 font-mono text-[clamp(1.375rem,4vw,2.75rem)] leading-tight font-semibold tracking-[-0.045em] wrap-anywhere">{record.domain}</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Status describes reachability at the time of the check. A listing is not an endorsement.
        </p>
        {!record.draft && <p className="print-address">{SITE_URL}/site/{record.domain}</p>}
      </header>
      {record.draft && (
        <p className="mt-2 border border-dashed border-rule-strong px-3 py-2">
          Draft. A person has not finished checking this record, and it is not included in the published site.
        </p>
      )}
      {record.affiliation && (
        <aside aria-label="Affiliation" className="mt-3 border border-rule-strong bg-sheet px-3 py-2">
          <p className="font-semibold">Affiliated site: {record.affiliation.relationship}</p>
          <p>{record.affiliation.note}</p>
          <p className="text-sm text-muted">Disclosed by the operator of this project.</p>
        </aside>
      )}

      <section id="status" tabIndex={-1} aria-labelledby="status-heading" className="record-summary mt-5">
        <h2 id="status-heading" className="sr-only">Status</h2>
        <dl className="status-facts">
          <Row label="Recorded status">
            <StatusLabel status={record.status} />
            {refs("status")}
          </Row>
          {record.redirects_to && (
            <Row label="Redirects to">
              <span className="font-mono">{record.redirects_to}</span>
              {refs("redirects_to")}
            </Row>
          )}
          <Row label="Last checked">
            {record.last_checked ? <time dateTime={record.last_checked} className="font-mono">{record.last_checked}</time> : "Not yet checked"}
            {refs("last_checked")}
          </Row>
          <Row label="Last seen online">
            {record.last_seen_online ? <time dateTime={record.last_seen_online} className="font-mono">{record.last_seen_online}</time> : "Not recorded"}
            {refs("last_seen_online")}
          </Row>
        </dl>
      </section>
      <div className="record-actions text-sm">
        {latestId && <a href={`#${latestId}`}>Latest history entry</a>}
        <a href="#sources">{record.sources.length} {record.sources.length === 1 ? "source" : "sources"} recorded</a>
        <Link href="/methodology#reading">How to read this record</Link>
        <Link href="/corrections">Request a correction</Link>
      </div>

      <div className="record-body grid min-w-0 gap-x-12 lg:grid-cols-[minmax(0,1fr)_13rem]">
        <nav aria-label="Record sections" className="record-nav mt-6 border-b border-rule pb-4 lg:order-2 lg:mt-8 lg:border-b-0 lg:border-l lg:pl-5">
          <h2 className="mb-2 text-sm font-semibold">On this record</h2>
          <ul className="flex flex-wrap gap-x-5 gap-y-0 text-sm lg:block">
            {SECTIONS.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}
          </ul>
        </nav>
        <div className="min-w-0 lg:order-1">
          <Section id="domain-dates" title="Domain dates">
            <dl className="grid grid-cols-2 border-b border-rule bg-sheet">
              <div className="min-w-0 border-r border-rule px-3 py-4">
                <dt className="text-muted">Domain registered on (registry)</dt>
                <dd className="mt-2 font-mono text-base wrap-anywhere sm:text-lg">
                  {record.registered_on ?? "Not recorded"}
                  {refs("registered_on")}
                </dd>
              </div>
              <div className="min-w-0 px-3 py-4">
                <dt className="text-muted">Site says it dates from (claim)</dt>
                <dd className="mt-2 font-mono text-base wrap-anywhere sm:text-lg">
                  {record.claimed_since ?? "Not recorded"}
                  {refs("claimed_since")}
                </dd>
              </div>
            </dl>
            <p className="mt-2 text-sm text-muted">
              The registry supplies the domain creation date. A site may state a founding date separately.
            </p>
          </Section>

          <Section id="disclosures" title="Disclosures on the site">
            <p className="mt-3 text-sm text-muted">These are observations of what the site discloses, not an independent verification of the claims.</p>
            <dl>
              {DISCLOSURE_FIELDS.map((field) => (
                <Row key={field} label={DISCLOSURE_LABELS[field]}>
                  {describeDisclosure(record.disclosures[field])}
                  {refs(field)}
                </Row>
              ))}
            </dl>
          </Section>

          <Section id="public-actions" title="Public actions">
            {record.public_actions.length === 0 ? (
              <None>None recorded. This does not mean that none exist.</None>
            ) : (
              <ul>
                {record.public_actions.map((action, i) => (
                  <li key={i} className="border-b border-rule py-3">
                    <p>
                      {action.title}
                      {refs("action-" + i)}
                    </p>
                    <p className="text-sm text-muted">
                      <time dateTime={action.date} className="font-mono">{action.date}</time>. {action.type}, {action.issuer}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section id="similar-names" title="Similar names">
            {record.similar_names.length === 0 ? (
              <None>None recorded.</None>
            ) : (
              <>
                <p className="py-1.5 text-sm text-muted">
                  Listed because the names could be confused. This does not imply common ownership, copying or intent.
                </p>
                <ul className="border-t border-rule">
                  {record.similar_names.map((entry, i) => (
                    <li key={entry.domain} className="border-b border-rule py-3 wrap-anywhere">
                      <span className="font-mono">{entry.domain}</span>: {entry.note}
                      {refs("similar-" + i)}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Section>

          <Section id="history" title="History">
            {record.history.length === 0 ? (
              <None>No changes recorded.</None>
            ) : (
              <>
                {record.history.length > 1 && (
                  <p className="mt-3 text-sm text-muted">{record.history.length} entries, oldest first.</p>
                )}
                <ol className="record-timeline">
                  {record.history.map((entry, i) => (
                    <li key={historyIds[i]} id={historyIds[i]} tabIndex={-1}>
                      <a href={`#${historyIds[i]}`} className="entry-date"
                        aria-label={`${entry.date}, history entry ${i + 1}`}>
                        <time dateTime={entry.date}>{entry.date}</time>
                      </a>
                      <p className="min-w-0 wrap-anywhere">
                        {entry.change}
                        {refs("history-" + i)}
                      </p>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </Section>

          <Section id="sources" title="Sources">
            <p className="mt-3 text-sm text-muted">
              <span className="print:hidden">
                Select a number to read the source details. Under “Cited in”, select a field to return to the observation.{" "}
              </span>
              URLs on the listed site appear as text.
            </p>
            {record.sources.length === 0 ? (
              <None>No sources recorded.</None>
            ) : (
              <>
                <SourceIndex sources={record.sources} />
                <ol>
                  {record.sources.map((source, i) => (
                    <SourceEntry key={source.id} source={source} number={i + 1} record={record} locations={locations} />
                  ))}
                </ol>
              </>
            )}
          </Section>
        </div>
      </div>
      <a className="inline-flex min-h-11 items-center text-sm print:hidden" href="#record-heading">Back to record heading</a>
    </article>
  );
}
