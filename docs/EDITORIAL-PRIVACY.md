# Editorial privacy checklist

The public identity is the project name, not a personal brand. Reduce unnecessary exposure while preserving a transparent methodology, corrections, source attribution and conflict-of-interest disclosures. Do not claim that the operator is anonymous, that the project is a government agency, or that a public issue is confidential.

## Before a release

- Review current Git author and committer metadata locally using `npm run privacy:check`. It prints counts only. Review any unexpected values privately; do not paste them into issues, CI output or public documentation. A GitHub no-reply address still identifies an account. A shallow clone is not a full-history audit.
- Check the public repository profile, earlier commits, issues, PRs, attached images, document properties, and deploy previews for accidental personal identifiers. Do not rewrite shared history or remove legitimate disclosures without a separate review.
- Check registrar privacy, RDAP exposure, DNS records, hosting team and preview access, analytics roles, account recovery and multifactor authentication in the relevant account settings. Do not change DNS, access or ownership in an aesthetic PR.
- Before adding a source: remove credentials and private identifiers from URLs; prefer stable public URLs, record the access date, and review any archive for personal data. Preserve the evidence, not private correspondence or registrant contact information.
- A public GitHub correction request exposes the submitting account. Do not solicit confidential tips, private documents or identifying material in that channel. Accepted changes remain in the history subject to existing removal exceptions.
- Check operator affiliation disclosures on the same terms as all other records.
- Confirm production still excludes drafts and indexing remains governed by `SITE_PUBLIC`.

## Browser policy

The site requests same-origin referrers only, no DNS prefetch, no camera, microphone or geolocation, and no MIME type sniffing. It does not add trackers or request a user's identity. These headers are defense in depth, not a guarantee of anonymity. Confirm them on a deployment before release. Analytics remains as described on the methodology page.

## Limits

An aesthetic identity, email alias, or noindex directive does not make a public repository or site anonymous. Hosting, registrar and Git provider accounts are outside this codebase. Retain appropriate accountability and comply with applicable disclosure requirements. Do not publish a private exposure assessment in the public repository.
