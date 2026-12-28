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
    <div className="prose">
      <h1>Methodology</h1>
      <p>
        This project documents the site doing the selling, not the product. Product lab results are out of scope.
      </p>

      <h2>Editorial rules</h2>
      <ol>
        <li><strong>Every claim has a source.</strong> If it cannot be linked and dated, it is not published.</li>
        <li>
          <strong>Describe, do not conclude.</strong> Write &ldquo;no address found on the site as of
          2026-12-27&rdquo;, not &ldquo;hiding their address&rdquo;.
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

      <h2>Reading domain dates</h2>
      <p>
        A registration date is a clue, not proof. A business can buy an older domain, move to a newer one, or register a
        name that someone else let expire. Records show the date and the site&rsquo;s own claim side by side and leave it
        there.
      </p>

      <h2>What this does not do</h2>
      <ul>
        <li>No scores, star ratings or &ldquo;legit&rdquo; and &ldquo;scam&rdquo; verdicts</li>
        <li>No recommendations, coupon codes, affiliate links or paid placement</li>
        <li>No dosing or medical information</li>
        <li>No personal details about private individuals, including from domain records</li>
        <li>No unsourced allegations or anonymous tips published as fact</li>
      </ul>
      <p>A listing is not an endorsement, and a missing record is not a clean bill of health.</p>

      <h2>Corrections</h2>
      <p>
        Anyone, including the operator of a listed site, can <Link href="/corrections">request a correction</Link>.
        Accepted changes are logged on the record. GitHub issues are public and show the submitting account; they are not a confidential tip channel.
      </p>

      <h2 id="disclosure">Disclosure</h2>
      <p>
        The operator of this project has other business interests in the peptide industry. Any listed site that the
        operator owns or earns from is labeled as such on its record. Listed sites cannot pay to be added, removed, reordered or reworded.
      </p>

      <h2 id="privacy">Privacy</h2>
      <p>
        This site uses Vercel Web Analytics to count page visits. It uses no third-party cookies, and tells
        visits apart with a hash made from each request. What you type in the domain search stays in your browser.
      </p>
      <p>
        The site is configured to omit the referrer on cross-origin navigation and disable DNS prefetch. Opening an external source still connects your browser to that destination. Source and archive links must be public, credential-free URLs.
      </p>
    </div>
  );
}
