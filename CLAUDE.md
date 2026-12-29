# peptides.website

A public, sourced record of websites that sell peptides. It documents the site doing the selling, not the product. `README.md` is the spec. If a request conflicts with it, stop and ask.

## Hard rule

**Never write a fact into a record without a source I supplied or you fetched in this session.** Do not fill a field from memory or inference. Leave it `null` or `not_checked`.

## Editorial rules

1. **Every claim has a source.** If it cannot be linked and dated, it is not published.
2. **Describe, do not conclude.** Write "no address found on the site as of 2026-12-27", not "hiding their address".
3. **Absence is dated.** "Not found" means not found on that day, on the pages checked.
4. **One template for every site.** Affiliated sites get the same fields and the same treatment.
5. **History is kept.** Add corrections to the log; do not silently rewrite old entries. Personal information and unlawful content are the exceptions and may be removed.
6. **Similar does not mean related.** `similar_names` never implies common ownership, copying or intent.

Also:

- No scores, ratings, verdicts, recommendations, coupon codes, affiliate links or paid placement.
- No dosing or medical information.
- No personal details about private individuals. Never print or save registrant or contact data from RDAP.
- Show `registered_on` and `claimed_since` side by side and draw no conclusion.
- Listed domains are plain text, never links.
- No red/green safety coding, badges, shields or checkmarks that imply approval.

## Records

- One file per domain: `data/sites/<domain>.json`. The shape is in `lib/schema.ts`, the rules in `lib/validate.ts`.
- In the private editorial workspace, new records start with `draft: true`. Only a person sets it to `false`, after checking the record by hand. Never commit drafts, worksheets or review reports to this public repository.
- Set a source's `kind` to `regulator`, `court` or `official` only if that body published the page. The validator cannot check this.
- Pages, search and the sitemap read records only through `getRecords()`, which leaves drafts out of production.

## Commands

| Command | Use |
|---|---|
| `npm run dev` | Local site with published records |
| `npm run validate` | Check every record; also runs before each build |
| `npm test` | Unit tests; each validator rule has a passing and a failing fixture |
| `npm run typecheck` | Types; does not need an earlier build |
| `npm run build` | Static production build, drafts left out |
| `npm run rdap -- example.com` | Print a registration date and its source; never edits records |

The owner uses Windows PowerShell. Give commands one per line, without `&&`.

## Environment

`SITE_PUBLIC=true` at build time allows indexing. With any other value every page is `noindex` and `robots.txt` disallows all. Do not set it unless asked.

## When changing things

- A schema change also updates the README field table, the fixtures and the record page.
- `/methodology` repeats the README's rules. Change both together.
- No database, auth or external runtime calls. The one exception is Vercel Web Analytics, for page visits only: no custom events, and never send search text. If this changes, update the Privacy section in the README and on `/methodology`.
