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
import { pageMetadata } from "@/lib/site";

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
  return pageMetadata({
    title: `${domain}: status, domain history and disclosures`,
    description: `Dated, sourced record of ${domain}: site status, domain registration date, stated founding date, disclosures and published regulatory actions.`,
    path: `/site/${domain}`,
    draft: record.draft,
  });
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
      <h2 id={id} className="scroll-mt-4 border-b border-rule-strong pb-2 text-lg font-semibold tracking-tight">{title}</h2>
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

function SourceEntry({ source, number, record }: { source: Source; number: number; record: SiteRecord }) {
  return (
    <li id={`source-${number}`} className="grid scroll-mt-4 grid-cols-[2.5rem_minmax(0,1fr)] border-b border-rule py-3">
      <span className="font-mono text-[0.8125rem] leading-6">[{number}]</span>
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
        <div className="mt-2 border-l-2 border-rule-strong bg-sheet px-3 py-2 text-sm">
          {source.archive_url && (
            isListedHost(source.archive_url, record) ? (
              <p>Archived copy: {source.archive_url}</p>
            ) : (
              <p><a href={source.archive_url} rel="nofollow noopener noreferrer" className="font-semibold">
                Archived copy of source [{number}]
              </a></p>
            )
          )}
          {source.archive_note && (
            <p><span className="font-medium">Archive note</span> · {source.archive_note}</p>
          )}
        </div>
      </div>
    </li>
  );
}

export default async function SitePage({ params }: Props) {
  const { domain } = await params;
  const record = getRecord(domain);
  if (!record) notFound();

  const order = record.sources.map((source) => source.id);
  const refs = (ids: string[]) => <SourceRefs ids={ids} order={order} />;

  return (
    <article className="min-w-0">
      <header className="border-b border-rule pb-5">
        <Link href="/" className="text-sm">All records</Link>
        <h1 className="mt-3 font-mono text-2xl font-semibold tracking-tight wrap-anywhere sm:text-4xl">{record.domain}</h1>
        <p className="mt-3 max-w-2xl text-muted">
          A dated record of site status, domain history and disclosures. A listing is not an endorsement.
        </p>
        <p className="mt-3 text-sm">
          <a href="#sources">{record.sources.length} {record.sources.length === 1 ? "source" : "sources"} recorded</a>
          {" · "}<Link href="/corrections">Request a correction</Link>
        </p>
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

      <div className="grid min-w-0 gap-x-12 lg:grid-cols-[minmax(0,1fr)_13rem]">
        <nav aria-label="Record sections" className="mt-6 border-b border-rule pb-4 lg:order-2 lg:mt-8 lg:border-b-0 lg:border-l lg:pl-5">
          <h2 className="mb-2 text-sm font-semibold">On this record</h2>
          <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm lg:block lg:space-y-2">
            {SECTIONS.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}
          </ul>
        </nav>
        <div className="min-w-0 lg:order-1">
          <Section id="status" title="Status">
            <p className="mt-3 text-sm text-muted">Status describes reachability, not whether the site is selling or whether it is safe.</p>
            <dl>
              <Row label="Status">
                <StatusLabel status={record.status} />
                {refs(record.fact_sources.status)}
              </Row>
              {record.redirects_to && (
                <Row label="Redirects to">
                  <span className="font-mono">{record.redirects_to}</span>
                  {refs(record.fact_sources.redirects_to)}
                </Row>
              )}
              <Row label="Last checked">
                {record.last_checked ? <time dateTime={record.last_checked} className="font-mono">{record.last_checked}</time> : "Not yet checked"}
                {refs(record.fact_sources.last_checked)}
              </Row>
              <Row label="Last seen online">
                {record.last_seen_online ? <time dateTime={record.last_seen_online} className="font-mono">{record.last_seen_online}</time> : "Not recorded"}
                {refs(record.fact_sources.last_seen_online)}
              </Row>
            </dl>
          </Section>

          <Section id="domain-dates" title="Domain dates">
            <dl className="grid grid-cols-2 border-b border-rule bg-sheet">
              <div className="min-w-0 border-r border-rule px-3 py-4">
                <dt className="text-muted">Domain registered on (registry)</dt>
                <dd className="mt-2 font-mono text-base wrap-anywhere sm:text-lg">
                  {record.registered_on ?? "Not recorded"}
                  {refs(record.fact_sources.registered_on)}
                </dd>
              </div>
              <div className="min-w-0 px-3 py-4">
                <dt className="text-muted">Site says it dates from (claim)</dt>
                <dd className="mt-2 font-mono text-base wrap-anywhere sm:text-lg">
                  {record.claimed_since ?? "Not recorded"}
                  {refs(record.fact_sources.claimed_since)}
                </dd>
              </div>
            </dl>
            <p className="mt-2 text-sm text-muted">
              A registration date is a clue, not proof. A business can buy an older domain, move to a newer one, or register a name that someone else let expire.
            </p>
          </Section>

          <Section id="disclosures" title="Disclosures on the site">
            <p className="mt-3 text-sm text-muted">These are observations of what the site discloses, not an independent verification of the claims.</p>
            <dl>
              {DISCLOSURE_FIELDS.map((field) => (
                <Row key={field} label={DISCLOSURE_LABELS[field]}>
                  {describeDisclosure(record.disclosures[field])}
                  {refs(record.disclosures[field].source_ids)}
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
                      {refs(action.source_ids)}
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
                  {record.similar_names.map((entry) => (
                    <li key={entry.domain} className="border-b border-rule py-3 wrap-anywhere">
                      <span className="font-mono">{entry.domain}</span>: {entry.note}
                      {refs(entry.source_ids)}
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
              <ol>
                {record.history.map((entry, i) => (
                  <li key={i} className="grid grid-cols-[minmax(0,1fr)] gap-x-4 gap-y-1 border-b border-rule py-3 sm:grid-cols-[7rem_minmax(0,1fr)]">
                    <time dateTime={entry.date} className="font-mono text-sm text-muted">{entry.date}</time>
                    <span className="wrap-anywhere">
                      {entry.change}
                      {refs(entry.source_ids)}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </Section>

          <Section id="sources" title="Sources">
            <p className="mt-3 text-sm text-muted">
              Numbered references link to this list. URLs on the listed site are shown as text, not purchasing links.
            </p>
            {record.sources.length === 0 ? (
              <None>No sources recorded.</None>
            ) : (
              <ol>
                {record.sources.map((source, i) => (
                  <SourceEntry key={source.id} source={source} number={i + 1} record={record} />
                ))}
              </ol>
            )}
          </Section>
        </div>
      </div>
    </article>
  );
}
