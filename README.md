# peptides.website

A public record of the websites that sell peptides: what is online, what has gone dark, and what the public record says. Every fact is dated and sourced.

**Status:** early build. The first milestone is 25 hand-checked sites.

## What this covers

This project documents the *site doing the selling*, not the product. It answers questions like:

- Is this site still online? If not, when was it last seen?
- When was the domain registered, and does that fit the site's own claims?
- Does the site name a legal entity, an address and a testing lab?
- Has a regulator or court published anything that names it?
- Which other sites have confusingly similar names?

Product lab results are out of scope.

## What this does not do

- No scores, star ratings or "legit" and "scam" verdicts
- No recommendations, coupon codes, affiliate links or paid placement
- No dosing or medical information
- No personal details about private individuals, including from domain records
- No unsourced allegations or anonymous tips published as fact

A listing is not an endorsement, and a missing record is not a clean bill of health.

## What each record holds

| Field | Description |
|---|---|
| `domain` | The domain being documented |
| `draft` | `true` until a person has checked the record; drafts are not published on the site |
| `status` | `live`, `offline`, `redirected`, `parked` or `unknown` |
| `last_checked` | Date a person last confirmed the status. May be empty only in a draft |
| `last_seen_online` | Last date the site was confirmed online, if known |
| `redirects_to` | Destination domain. Required when the status is `redirected`, otherwise empty |
| `registered_on` | Creation date from the domain registry (RDAP) |
| `claimed_since` | Founding year, month or date the site states about itself, if any |
| `fact_sources` | Source ids for each field above from `status` to `claimed_since` |
| `affiliation` | `relationship` and `note` for any ownership or earnings link between the site and this project's operator. This is the operator's own disclosure, so it cites no source |
| `disclosures` | Whether a legal entity, address, testing lab and refund policy were `found`, `not_found` or `not_checked`, each with `checked_on` and `source_ids` |
| `public_actions` | Published regulatory letters and court filings that name the site: `type`, `issuer`, `date`, `title`, `source_ids`. Each cites a regulator, court or official source |
| `similar_names` | Other domains that could be confused with this one: `domain`, `note`, `source_ids` |
| `history` | Dated log of status changes, rebrands and redirects, oldest first: `date`, `change`, `source_ids` |
| `sources` | `id`, `kind` (`regulator`, `court`, `official` or `other`), `url`, `accessed_on`, and an `archive_url` or an `archive_note` on why no archive exists |

Records are stored as one JSON file per domain in `data/sites/`.

## Editorial rules

1. **Every claim has a source.** If it cannot be linked and dated, it is not published.
2. **Describe, do not conclude.** Name the pages checked, the date and what appeared there.
3. **Absence is dated.** "Not found" means not found on that day, on the pages checked.
4. **One template for every site.** Affiliated sites get the same fields and the same treatment.
5. **History is kept.** Corrections are added to the log, and old entries are not silently rewritten. Personal information and unlawful content are the exceptions and may be removed.
6. **Similar does not mean related.** `similar_names` never implies common ownership, copying or intent.

### Reading a record

Status describes reachability at the time of the check. A person confirms the status on the last checked date. Last seen online records the most recent confirmed online date, when known.

“Found” records what the site named on the date shown. “Not found” applies only to the pages checked on the recorded date. “Not checked” means no check is recorded for the field.

Numbered citations lead to the source URL and access date. The links under “Cited in” return to the observation. Source access dates are separate from archive capture dates and the dates of public actions. Archive notes describe the circumstances of the check. Other captures may exist.

### Reading domain dates

The registry supplies the domain creation date. The site may give a founding year or date. Records show both side by side. Neither date establishes how long the current operator has used the domain.

## New record proposals

[Propose a domain with dated public sources](docs/CONTRIBUTING.md). Do not submit completed JSON. Maintainers can run `npm run archive:sources -- example.com` to list Wayback searches for manual review.

## Corrections

Anyone, including the operator of a listed site, can request a correction by opening a [public correction issue](https://github.com/utilityincoming/peptides-website/issues/new?template=correction.yml) with the domain, field, proposed change and exact public URLs. Include the date each page was checked (YYYY-MM-DD) and limit any absence to those pages on that date. For a public action, cite the issuing body. Accepted changes are logged on the record. GitHub issues are public and show the submitting account. They are not a confidential tip channel. Please do not post personal information, private correspondence, credentials or unredacted screenshots in an issue.

## Disclosure

The operator of this project has other business interests in the peptide industry. Any listed site that the operator owns or earns from is labeled as such on its record. Listed sites cannot pay to be added, removed, reordered or reworded.

## Privacy

The site uses Vercel Web Analytics to count page visits. It uses no third-party cookies, and tells visits apart with a hash made from each request. What you type in the domain search stays in your browser. The site is configured to omit the referrer on cross-origin navigation and disable DNS prefetch. Opening an external source still connects your browser to that destination. Source and archive links must be public, credential-free URLs.

For maintainers: [editorial privacy checklist](docs/EDITORIAL-PRIVACY.md).

## Indexing checks

Indexing is off by default. The build requires an explicit `SITE_PUBLIC=true` for indexing. Development and non-production Vercel builds remain excluded. Drafts never receive indexing permission. Keep the setting unchanged until the operator explicitly authorizes indexing. The JSON downloads retain their own noindex headers.

Run `npm run smoke:publication` after the production build with the same environment settings. It checks each published HTML page against its canonical URL, Open Graph URL and robots directives, compares the sitemap with the complete public route set, and checks the Dataset and WebPage structured data. The sitemap lists published routes even while crawling is disabled. These checks inspect local output only.

## Research workflow and dataset

Use `npm run review:visits` for a blank local worksheet and [preview instructions](docs/RECORD-REVIEW.md#human-status-visits) for human-confirmed visits. The tool writes temporary files only.

Run `npm run review:queue` locally for the draft review queue, hypothetical publication validation and progress toward 25 published records. It also lists source entries accessed at least 30 UTC calendar days ago across drafts and published records. Use `npm run --silent review:queue -- --summary` for aggregate counts. Reminders do not affect validation. The command never changes records or approves publication. After `npm run build`, run `npm run smoke:publication` to verify the local production build's record routes, homepage, sitemap and dataset; CI runs this check automatically. Run `npm run observe -- <record-domain>` for a single HTTPS HEAD observation, or `npm run observe -- --published` for published records only. These observations are not editorial statuses, never edit data, and require manual confirmation. See [review workflow](docs/RECORD-REVIEW.md).

The [dataset guide](https://peptides.website/dataset) is served at `/dataset`. The published, versioned JSON snapshot is available at `/dataset.json`. It contains no drafts even in development. The schema version identifies the export format. The response links to `/dataset.schema.json` with the `describedby` relation.

The JSON Schema (2020-12) describes the published structure using the existing record fields. Check that `count` equals the length of `records`. Resolve each ID from `fact_sources` or `source_ids` against the same record’s `sources`. Cross-field rules, editorial validation and human source review remain separate. The guide reports the uncompressed UTF-8 byte count including the trailing newline.

## External citations

Use `npm run check:citations -- --published` for an optional local check of recorded HTTPS sources and archive links. See [citation checks](docs/RECORD-REVIEW.md#citation-checks) for the single-domain command, scope and manual verification steps. This is separate from the production monitor. It never saves response bodies, changes records or submits archive captures.

## Production register checks

The **Production register checks** workflow runs daily at 12:17 UTC and on manual dispatch from main. To run the same check from a checkout of the deployed revision, use `npm run check:production`.

The check requests only the register’s own public pages, published record routes, dataset, schema, sitemap and robots file. It compares the deployment with the checkout and checks canonical URLs, indexing directives and privacy headers. Internal page links and fragments are checked against the pages already downloaded. It never follows redirects, probes draft routes, visits vendor or archive links, changes records or submits issues. Both the production check and local publication smoke tests compare homepage record links with the published set. They scan public responses for known offline review fields and check the homepage and guides for draft domains. Record observations may cite other domains. These checks report the affected route and issue category without printing matched content.

A mismatch may occur while a deployment is pending. Compare the deployed revision with main and rerun the workflow after deployment. A failed request describes the monitor’s observation only. No listed site status changes. If indexing is explicitly authorized later, align the monitor’s expected `SITE_PUBLIC` setting with that deployment.

## Browser checks

After the production build, CI runs Chrome against the local site. It checks keyboard focus, narrow layouts, the published table without JavaScript and whether scrolling through results triggers record downloads. Automated axe checks sample the public page types at mobile and desktop widths. The test tools install in a temporary runner directory and stay out of the site bundle. Manual keyboard and screen reader review remains useful.

## Roadmap

- [x] Record schema and validation
- [ ] First 25 records, checked by hand
- [x] Static record pages and search by domain
- [x] Methodology and corrections pages
- [ ] Scheduled uptime and redirect checks, confirmed by a person before a status changes
- [x] Downloadable dataset (published records only; schema version 1)

## Disclaimer

For information only. Nothing here is legal, medical or purchasing advice.
