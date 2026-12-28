import { pageMetadata, REPO_URL } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Corrections: how to request a change to a record",
  description: "How to request a correction to a record on peptides.website by opening a GitHub issue with a source.",
  path: "/corrections",
});

export default function CorrectionsPage() {
  return (
    <div className="prose">
      <h1>Corrections</h1>
      <p>Anyone, including the operator of a listed site, can request a correction.</p>

      <div className="border border-rule-strong bg-sheet px-3 py-2">
        <p className="font-semibold">Do not post personal information.</p>
        <p>
          GitHub issues are public and show the submitting account; this is not a confidential tip channel.
          Leave out names, home addresses, phone numbers, email addresses, order details, health information,
          credentials and private correspondence. Redact screenshots before sharing.
        </p>
      </div>

      <h2>How to open an issue</h2>
      <ol>
        <li>
          Open the <a href={`${REPO_URL}/issues/new?template=correction.yml`}>correction form on GitHub</a>. You need a
          free GitHub account.
        </li>
        <li>Give the domain and the field that should change.</li>
        <li>Describe the change you propose, in neutral words.</li>
        <li>Link to a public source that supports it. A change without a source cannot be published.</li>
      </ol>

      <h2>What happens next</h2>
      <p>
        A person checks the source. Accepted changes are added to the record&rsquo;s history, and old entries are not
        silently rewritten. Personal information and unlawful content are the exceptions and may be removed.
      </p>
    </div>
  );
}
