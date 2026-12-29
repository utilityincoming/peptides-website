# Propose a new record

Open a [New record proposal](https://github.com/utilityincoming/peptides-website/issues/new?template=new-record.yml).
Send the domain and dated public sources. Do not submit a completed JSON file.

- Give the domain alone, without a scheme or path.
- List the pages you checked, the date of each visit (YYYY-MM-DD) and the public URL for each observation.
- Describe only what appeared on those pages. If you did not find a disclosure, identify the exact pages and date. Leave unchecked items out.
- Use a regulator's or court's own publication for a public action.

Issues are public and identify your GitHub account. Omit private correspondence, personal or registrant information, credentials, tracking links and unredacted screenshots. Do not include product advice, endorsements or allegations.

A maintainer prepares a draft in the private editorial workspace. Only reviewed, published records belong in this repository. Only a person who has checked the record by hand may publish it. For an existing record, use the [correction process](../README.md#corrections).

## Archive checks for maintainers

Run `npm run archive:sources -- example.com` with the record domain. It reads published records, and prints Wayback searches. It makes no requests or edits.

Open a search manually. Check that the capture shows the cited page and supports the dated observation. Use the public snapshot URL in `archive_url`, never the search URL. If you cannot verify a copy, leave the URL null and explain why in `archive_note`. Keep the original URL and access date. Run `npm run validate` after editing.
