# Record review workflow

The first milestone is 25 **human-checked published records**, not 25 domain names in a file. Maintain one template for every domain, including affiliated sites.

1. Run `npm run review:queue` locally. It reports draft fields to review, published count, distance to the milestone, and validation problems that would prevent publication if the draft flag were removed. This simulation does not edit records, and an empty problem list is not approval or a safety score.
2. For a domain already in the register, use `npm run rdap -- example.com` for a registration date and its source. Inspect the public website directly and record the date, precise pages checked and source IDs. Never retain private registrant/contact data.
3. Optional: run `npm run observe -- example.com` (replace with a domain already in the register). The HTTPS HEAD check is a transport signal only. It uses one public IPv4 address, verifies TLS, does not follow redirects, and does not save response bodies, credentials or raw URLs. A failed request, a 403 or a redirect alone does not establish a site's published status. Review independently in a normal browser before updating a record.
4. Check sources and archive availability, regulatory or court documents when applicable, dated disclosure observations, domain dates versus claims, and the project operator's affiliation. Leave unknown or unchecked fields as such.
5. Review for personal information, neutral wording and correct source references. A person alone changes `draft` to `false` after checking the record. Log any accepted corrections; do not silently rewrite history.
6. Run the validation, tests, typecheck and build commands. Inspect the record and its references in development, then review the publication PR. Run the local production smoke test after building (`npm run smoke:publication`); CI does this automatically. The smoke test checks homepage record links, dossier routes, datasets, sitemap and selected privacy headers against the current published set, and verifies every draft route returns 404. CI also runs a second disposable build using a synthetic record on the reserved example.com domain to exercise the published route. The fixture is never committed or deployed. The checks do not contact listed sites or establish the truth of any record.

## Human status visits

Run `npm run review:visits` to create a temporary JSON worksheet outside the repository. Each draft awaiting its first status check has one row. Only the domain is prefilled. The command does not open websites.

1. In a normal browser, visit the exact public page on the recorded domain. Remove unvisited rows from the worksheet. Keep the original blank worksheet if you plan to do several batches. Never enter personal information, private URLs or credentials.
2. Enter the visit date in `checked_on` (YYYY-MM-DD), the exact starting URL in `page_url`, and the observed `status` from the [record fields](../README.md). For `redirected`, enter the destination domain in `redirects_to`. Otherwise leave it null. The worksheet accepts HTTP(S) pages without credentials or query parameters. Use the regular manual workflow for evidence outside that scope.
3. Write a neutral, dated observation in `observation` for the history entry. Record the verified `archive_url` or explain the archive situation in `archive_note`. Only set `human_confirmed` to true when a person has checked the status. Leave inconclusive visits out. Do not substitute transport results, archived documents or earlier access dates.
4. Save the completed rows as a UTF-8 JSON array. Replace the example path below with the local file path.

```powershell
npm run review:visits -- --preview "C:\path\to\visits.json"
```

The command validates the batch before writing temporary draft copies. Each copy appends the supplied source and history entry, cites the visit for status, check date and any redirect, and leaves `last_seen_online` untouched. Review that field separately. The tool cannot verify the visit or confirm that the evidence supports the observation.

Compare each preview with the current draft and review every citation. Transfer only reviewed changes to the draft, preserving earlier evidence. Rerun the queue and follow the publication handoff below. Delete temporary files when finished. Keep worksheets and temporary copies out of version control.

## Source access dates and the publication queue

Run the queue before a publication review or when checking the published register. The first output line from the script is an aggregate JSON summary. For that line alone, use the second command. The third sets a different reminder interval for one run.

```powershell
npm run review:queue
npm run --silent review:queue -- --summary
npm run review:queue -- --days 14
```

- The milestone counts published records only. Each draft appears in one of two validation counts. Both groups need a human check. The field breakdown counts each affected draft once per field, so counts across fields can overlap. The local workspace has a **Publication issues** filter for drafts with validation issues.
- The queue counts each source entry once per record, even if several fields cite it. The default reminder begins 30 UTC calendar days after `accessed_on`, including day 30. The local workspace uses that default for its **Source reminders** filter. Regenerate the workspace to update the ages.
- Match a reminder's domain, source ID and access date to the source in the record. The field list uses zero-based array positions. For a current observation, check the exact cited page and record any change with dated evidence. Keep historical evidence and its original dates. Never advance a date just to clear a reminder.
- An older access date alone says nothing about whether a page changed, remains reachable or supports a claim. Reminders do not affect validation, publication or the order of public records. Sources without a recorded entry have no age to calculate.
- CI checks the command without printing the queue summary. Run `npm run review:workspace` locally for numbered slots 1–25. Published domains appear alphabetically, followed by drafts ordered by validation issue count and domain, then open slots. Positions can change after edits. All drafts remain available below the list. Single-domain worksheets omit the backlog. The queue reads local data only. It does not probe sites, schedule checks, save reports or change records. Keep detailed output local.

## Field checklist

See the [2026-12-28 founding draft review](FOUNDING-REVIEW.md) for the initial evidence inventory. Regenerate the checklist locally for the current draft set or a single draft.

```powershell
npm run review:drafts
npm run review:drafts -- aminoclub.com
```

Match each bracketed source ID to the URL and access date under Sources and archives. For an absence, check the date and exact cited pages. Keep unchecked fields separate. Verify any recorded copy manually, including its timestamp, before relying on it. Never paste a Wayback search URL into a record. Leave private review notes out of version control.

The commands read validated local files and print to the terminal. They do not fetch pages, write records or authorize publication.

## Local review workspace

Run one of these commands for every draft or for a single draft.

```powershell
npm run review:workspace
npm run review:workspace -- aminoclub.com
```

Open the printed file URL in a browser. Expand a domain and follow the numbered references to compare the fields with the source list. Publication validation issues are separate from unchecked items that may remain unknown. Copy listed-site URLs manually. External links and Wayback searches contact their destinations only when you open them. Verify capture dates and contents yourself.

The HTML is a snapshot in a new system temporary folder. Regenerate it after record edits. Checkboxes are scratch space for the current review. They never update records or grant approval. Keep the file local, delete it after use and do not attach it to issues or CI artifacts.

### Using the review filters

Select a work item to narrow the list. Counts beside filters refer to drafts. The heading counts individual unchecked disclosures, missing registry dates, unverified capture candidates and FDA reviews within the generated file. Use All drafts to restore the list. Filtering leaves temporary checkboxes intact.

Source numbers jump to the matching evidence. Verify the capture timestamp and the cited text before recording any copy. Registry candidates show a timestamp only. An FDA index check describes the linked row on the date shown. Reopen the index and match the recipient, issue date and case number before drawing on a later document.

The local renderer uses [review-evidence.json](review-evidence.json), a transcription of the [archive lookup](ARCHIVE-REVIEW.md) and [FDA review](FDA-FOLLOW-UP.md). When repeating a review, update the dated report and its corresponding snapshot entries together. Keep source IDs, full original URLs and access dates aligned. A changed source or action can hide a historical match until the new evidence is checked. The snapshot never populates record fields.

## Citation checks

Run the following only when you intend to contact the public hosts of the recorded citations. Use the first command for published records or the second for one existing domain, including a draft.

```powershell
npm run check:citations -- --published
npm run check:citations -- peptidesciences.com
```

The command checks original URLs and recorded archive URLs sequentially using HTTPS HEAD. It makes no Wayback searches and never opens an unverified replay candidate. It omits fragments, skips registry entries, credentials, query strings, nonstandard ports and non-HTTPS URLs, and stops on HTTP 429. It uses the observation tool’s public IPv4 and TLS checks. The destination sees the requesting network address.

Match each local output row to the domain, source ID, access date and target. The observation time is UTC. A response code alone cannot confirm what a page says. Some servers handle HEAD differently from a browser visit. Check redirects, errors and content manually. Preserve original source dates and scoped observations. Never replace a citation or advance a check date solely from this output. Keep the local report private.

The draft workspace compares the UTC capture day with the recorded access date. Even a same-day match requires a person to compare content. See the [archive follow-up](ARCHIVE-FOLLOW-UP.md) for the separate retry of unresolved metadata lookups.

## Archive availability

See the [dated archive review](ARCHIVE-REVIEW.md). To repeat the lookup for one domain or every validated record, including drafts, run one command locally.

```powershell
npm run archive:check -- aminoclub.com
npm run archive:check -- --all
```

This optional command sends the public source URL (without its fragment) and access date to the [Internet Archive availability API](https://archive.org/help/wayback_api.php). It skips credentials and query strings, requests metadata sequentially and stops on rate limiting. No saved copies are requested, no source documents are fetched and no records are edited. The offline `archive:sources` command remains available.

- `candidate` means the response gave an exact timestamped replay URL with status 200. Compare the archived text, date and page identity to the cited observation. Check for redirects, access screens and personal information. A later capture alone cannot establish what appeared on an earlier date.
- `empty` means the API returned an empty snapshot object for this lookup. It says nothing about other URLs, dates or archive services.
- `unverified`, `skipped` and `rate-limited` require a separate check. Never infer absence from a failed request.

Only paste a snapshot URL after manual review. Keep the original source URL, access date and dated scope. Leave a note if no suitable copy is verified. For registry URLs, review metadata only and never save or display registrant or contact information.

## Regulatory follow-up

Start with the [dated FDA follow-up review](FDA-FOLLOW-UP.md). For each warning letter, compare the issue date, recipient, MARCS-CMS number and named domain to the original document. Check the response and closeout columns separately. Keep the posting date distinct from the issue date.

Keep blank index checks in the dated review log. If a later public document supports a change, cite its direct URL and access date, preserve the original action and add a dated history entry in chronological order. For a new public action, identify its issuer and cite the official document. Route the draft through the same human review as any other change.

## Publication handoff

For each record, a human checks the full evidence and confirms the operator's affiliation (a null field by itself does not prove no relationship). Do not enter reviewer identities, private contact data or confidential notes in the public repository. Unknown or unchecked facts may remain unknown; do not fill them to satisfy a checklist. If a source cannot be checked, leave the fact unchecked or the record in draft, as appropriate. Only the human reviewer changes `draft` to `false` in a publication PR. Keep `SITE_PUBLIC` unchanged until the operator explicitly authorizes indexing. After deployment, repeat the smoke checks against the deployed site using only public pages; no production deployment happens in the local smoke test.

## Download

`/dataset.json` is a static JSON snapshot of the published register (schema version 1), sorted by domain, with the records and evidence fields unchanged. It excludes every draft in every environment, including dev. A zero count is valid. The public repository itself is separate from the published site and may contain drafts.

## Manual monitoring pilot

`npm run observe -- --published` produces a sequential local report of unverified HTTPS observations; it does not edit records or automatically propose a status. No probes run at build time. Requests reveal the requesting network address to the destination; use an appropriate authorized environment. IPv6-only sites, access restrictions, DNS errors and other failures require manual review. Do not publish raw monitoring logs or use a public workflow artifact as a confidential review queue. Once there are published records, review this pilot and choose an authorized private scheduler or manual cadence. Scheduling is intentionally not enabled in this PR.
