import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SourceRefs } from "@/components/source-refs";
import { StatusLabel } from "@/components/status-label";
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
  if (!getRecord(domain)) notFound();
  return pageMetadata({
    title: `${domain}: status, domain history and disclosures`,
    description: `Dated, sourced record of ${domain}: site status, domain registration date, stated founding date, disclosures and published regulatory actions.`,
    path: `/site/${domain}`,
  });
}

const DISCLOSURE_LABELS: Record<(typeof DISCLOSURE_FIELDS)[number], string> = {
  legal_entity: "Legal entity",
  address: "Address",
  testing_lab: "Testing lab",
  refund_policy: "Refund policy",
};

function describeDisclosure({ result, checked_on }: Disclosure): string {
  if (result === "not_checked") return "Not checked";
  return result === "found" ? `Found on the site as of ${checked_on}` : `Not found on the pages checked as of ${checked_on}`;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-7">
      <h2 className="border-b border-rule-strong pb-1">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-x-3 border-b border-rule py-1.5 sm:grid-cols-[12rem_1fr]">
      <dt className="text-muted">{label}</dt>
      <dd className="wrap-anywhere">{children}</dd>
    </div>
  );
}

function None({ children }: { children: ReactNode }) {
  return <p className="py-1.5 text-muted">{children}</p>;
}

function SourceEntry({ source, number, record }: { source: Source; number: number; record: SiteRecord }) {
  return (
    <li id={`source-${number}`} className="grid scroll-mt-4 grid-cols-[2.25rem_1fr] border-b border-rule py-1.5">
      <span className="font-mono text-[0.8125rem] leading-6">[{number}]</span>
      <div className="wrap-anywhere">
        {isListedHost(source.url, record) ? (
          <span>{source.url}</span>
        ) : (
          <a href={source.url} rel="nofollow noopener noreferrer">{source.url}</a>
        )}
        <p className="text-sm text-muted">
          Accessed {source.accessed_on}.{" "}
          {source.archive_url && (
            <a href={source.archive_url} rel="nofollow noopener noreferrer">Archived copy</a>
          )}
          {source.archive_url && source.archive_note && ". "}
          {source.archive_note}
        </p>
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
    <article>
      <h1 className="font-mono wrap-anywhere">{record.domain}</h1>
      {record.draft && (
        <p className="mt-2 border border-dashed border-rule-strong px-3 py-2">
          Draft. Not checked by a person yet, and not included in the published site.
        </p>
      )}
      {record.affiliation && (
        <aside aria-label="Affiliation" className="mt-3 border border-rule-strong bg-sheet px-3 py-2">
          <p className="font-semibold">Affiliated site: {record.affiliation.relationship}</p>
          <p>{record.affiliation.note}</p>
          <p className="text-sm text-muted">Disclosed by the operator of this project.</p>
        </aside>
      )}

      <Section title="Status">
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
            {record.last_checked ?? "Not yet checked"}
            {refs(record.fact_sources.last_checked)}
          </Row>
          <Row label="Last seen online">
            {record.last_seen_online ?? "Not recorded"}
            {refs(record.fact_sources.last_seen_online)}
          </Row>
        </dl>
      </Section>

      <Section title="Domain dates">
        <dl className="grid grid-cols-2 border-b border-rule">
          <div className="border-r border-rule py-2 pr-3">
            <dt className="text-muted">Domain registered on</dt>
            <dd className="text-lg">
              {record.registered_on ?? "Not recorded"}
              {refs(record.fact_sources.registered_on)}
            </dd>
          </div>
          <div className="py-2 pl-3">
            <dt className="text-muted">Site says it dates from</dt>
            <dd className="text-lg">
              {record.claimed_since ?? "Not recorded"}
              {refs(record.fact_sources.claimed_since)}
            </dd>
          </div>
        </dl>
        <p className="mt-2 text-sm text-muted">
          A business can buy an older domain, move to a newer one, or register a name that someone else let expire.
        </p>
      </Section>

      <Section title="Disclosures on the site">
        <dl>
          {DISCLOSURE_FIELDS.map((field) => (
            <Row key={field} label={DISCLOSURE_LABELS[field]}>
              {describeDisclosure(record.disclosures[field])}
              {refs(record.disclosures[field].source_ids)}
            </Row>
          ))}
        </dl>
      </Section>

      <Section title="Public actions">
        {record.public_actions.length === 0 ? (
          <None>None recorded. This does not mean that none exist.</None>
        ) : (
          <ul>
            {record.public_actions.map((action, i) => (
              <li key={i} className="border-b border-rule py-1.5">
                <p>
                  {action.title}
                  {refs(action.source_ids)}
                </p>
                <p className="text-sm text-muted">
                  {action.date}. {action.type}, {action.issuer}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Similar names">
        {record.similar_names.length === 0 ? (
          <None>None recorded.</None>
        ) : (
          <>
            <p className="py-1.5 text-sm text-muted">
              Listed because the names could be confused. This does not imply common ownership, copying or intent.
            </p>
            <ul className="border-t border-rule">
              {record.similar_names.map((entry) => (
                <li key={entry.domain} className="border-b border-rule py-1.5 wrap-anywhere">
                  <span className="font-mono">{entry.domain}</span>: {entry.note}
                  {refs(entry.source_ids)}
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>

      <Section title="History">
        {record.history.length === 0 ? (
          <None>No changes recorded.</None>
        ) : (
          <ol>
            {record.history.map((entry, i) => (
              <li key={i} className="grid grid-cols-[6.5rem_1fr] border-b border-rule py-1.5">
                <time dateTime={entry.date}>{entry.date}</time>
                <span className="wrap-anywhere">
                  {entry.change}
                  {refs(entry.source_ids)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </Section>

      <Section title="Sources">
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
    </article>
  );
}
