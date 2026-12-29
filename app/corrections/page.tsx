import Link from "next/link";
import { GuideLayout } from "@/components/guide-layout";
import { pageMetadata, REPO_URL } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Corrections and new record proposals",
  description: "How to correct a published record or propose a domain with dated public sources, and what to leave out of a public issue.",
  path: "/corrections",
});

export default function CorrectionsPage() {
  return (
    <GuideLayout
      title="Corrections"
      intro="Anyone, including the operator of a listed site, can request a correction. Start by checking whether the domain has a published record."
      sections={[
        {
          id: "prepare",
          title: "Before you submit",
          content: (
            <>
              <p><Link href="/#records">Search the register</Link> by domain. Open the record and follow the
                numbered citation for the field you want to correct.</p>
              <aside className="notice" aria-label="Public issue privacy">
                <strong>GitHub issues are public and identify your account.</strong> Do not post personal or
                registrant details, names, home addresses, phone numbers, email addresses, order details, health
                information, credentials or private correspondence. Redact screenshots before sharing.
              </aside>
            </>
          ),
        },
        {
          id: "correction",
          title: "Correct a record",
          content: (
            <>
              <ol>
                <li>Give the domain and the field that should change.</li>
                <li>Describe the proposed change in neutral words. For each public page, include the exact URL
                  and the date you checked it (YYYY-MM-DD).</li>
                <li>If you could not find an item, identify the pages checked on that date. For a public action,
                  cite the issuing regulator, court or other official source.</li>
              </ol>
              <p>Use a GitHub account to submit a public issue. A change needs a dated source.</p>
              <a className="issue-link" href={`${REPO_URL}/issues/new?template=correction.yml`}>
                Open the correction form on GitHub
              </a>
            </>
          ),
        },
        {
          id: "proposal",
          title: "Propose a new record",
          content: (
            <>
              <p>If the domain has no published record, give the domain, the pages checked, the date of each
                visit and the public URLs. Leave out unchecked items. Do not submit a completed JSON file.</p>
              <a className="issue-link" href={`${REPO_URL}/issues/new?template=new-record.yml`}>
                Open the public proposal form on GitHub
              </a>
            </>
          ),
        },
        {
          id: "review",
          title: "What happens next",
          content: (
            <>
              <p>A person checks the evidence. Accepted corrections appear in the record&rsquo;s history.
                Earlier entries remain visible unless they contain personal information or unlawful content.</p>
              <p>New records remain drafts until a person reviews them.
                {" "}<Link href="/methodology#reading">How to read a record</Link></p>
            </>
          ),
        },
      ]}
    />
  );
}
