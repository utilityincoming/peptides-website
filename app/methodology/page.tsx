import { GuideLayout } from "@/components/guide-layout";
import Link from "next/link";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Methodology: how records are made",
  description: "What peptides.website documents, what it leaves out, and the editorial rules that every record follows.",
  path: "/methodology",
});

// The wording follows README.md, which is the source for these rules. Change both together.
export default function MethodologyPage() {
  return (
    <GuideLayout
      title="Methodology"
      intro="The register documents websites that sell peptides. Product lab results are outside its scope."
      sections={[
        {
          id: "reading",
          title: "Reading a record",
          content: (
            <>
              <p>A person checks each record before publication. Drafts stay out of the public register and dataset.</p>
              <dl>
                <div><dt>Status</dt><dd>Whether the site was reachable at the time of the check. A reachable site may have stopped selling.</dd></div>
                <div><dt>Last checked</dt><dd>The date a person confirmed the recorded status.</dd></div>
                <div><dt>Last seen online</dt><dd>The last date the site was confirmed online, when known.</dd></div>
                <div><dt>Found</dt><dd>The site named the item on the date shown. This describes what the site said.</dd></div>
                <div><dt>Not found</dt><dd>The reviewer did not find the item on the pages checked on the recorded date. The observation covers only those pages.</dd></div>
                <div><dt>Not checked</dt><dd>No check is recorded for this field.</dd></div>
              </dl>
              <p><Link href="/#records">Search the register</Link></p>
            </>
          ),
        },
        {
          id: "sources",
          title: "Sources and archives",
          content: (
            <>
              <p>Select a numbered citation to see the source URL and access date. Under &ldquo;Cited in&rdquo;, choose a field to return to the observation.</p>
              <p>The access date records when the source was consulted. An archived copy has its own capture date. An archive note explains the circumstances of the check. Other captures may exist.</p>
              <p>For a public action, the record cites a regulator, court or other official source. The date of an action and the date the source was accessed are separate.</p>
            </>
          ),
        },
        {
          id: "rules",
          title: "Editorial rules",
          content: (
            <>
              <ol>
                <li><strong>Every claim has a source.</strong> If it cannot be linked and dated, it is not published.</li>
                <li>
                  <strong>Describe, do not conclude.</strong> Name the pages checked, the date and what appeared there.
                </li>
                <li>
                  <strong>Absence is dated.</strong> &ldquo;Not found&rdquo; means not found on that day, on the pages checked.
                </li>
                <li>
                  <strong>One template for every site.</strong> Affiliated sites get the same fields and the same treatment.
                </li>
                <li>
                  <strong>History is kept.</strong> Corrections are added to the log, and old entries are not silently
                  rewritten. Personal information and unlawful content are the exceptions and may be removed.
                </li>
                <li>
                  <strong>Similar does not mean related.</strong> Similar names never imply common ownership, copying or intent.
                </li>
              </ol>
            </>
          ),
        },
        {
          id: "domain-dates",
          title: "Reading domain dates",
          content: (
            <>
              <p>
                The registry supplies the domain creation date. The site may give a founding year or date. Records show both side by side. Neither date establishes how long the current operator has used the domain.
              </p>
            </>
          ),
        },
        {
          id: "scope",
          title: "What this does not do",
          content: (
            <>
              <ul>
                <li>No scores, star ratings or &ldquo;legit&rdquo; and &ldquo;scam&rdquo; verdicts</li>
                <li>No recommendations, coupon codes, affiliate links or paid placement</li>
                <li>No dosing or medical information</li>
                <li>No personal details about private individuals, including from domain records</li>
                <li>No unsourced allegations or anonymous tips published as fact</li>
              </ul>
              <p>A listing is not an endorsement, and a missing record is not a clean bill of health.</p>
            </>
          ),
        },
        {
          id: "corrections",
          title: "Corrections",
          content: (
            <>
              <p>
                Anyone, including the operator of a listed site, can <Link href="/corrections">request a correction</Link>.
                Give the field, the pages checked, the date of each visit and a public source for the change. Accepted changes appear in the record&rsquo;s history. GitHub issues are public and identify the submitting account.
              </p>
            </>
          ),
        },
        {
          id: "disclosure",
          title: "Disclosure",
          content: (
            <>
              <p>
                The operator of this project has other business interests in the peptide industry. Any listed site that the
                operator owns or earns from is labeled as such on its record. Listed sites cannot pay to be added, removed, reordered or reworded.
              </p>
            </>
          ),
        },
        {
          id: "privacy",
          title: "Privacy",
          content: (
            <>
              <p>
                This site uses Vercel Web Analytics to count page visits. It uses no third-party cookies, and tells
                visits apart with a hash made from each request. What you type in the domain search stays in your browser.
              </p>
              <p>
                The site is configured to omit the referrer on cross-origin navigation and disable DNS prefetch. Opening an external source still connects your browser to that destination. Source and archive links must be public, credential-free URLs.
              </p>
            </>
          ),
        },
      ]}
    />
  );
}
