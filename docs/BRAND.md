# peptides.website — civic identity system

A quiet identity for a source-led domain register. This is an independent information project, **not** a regulator, public authority, scientific laboratory, seller review site or endorsement service.

## Mark

The mark is two oblique strokes, \`//\`. Treat them as an editorial delimiter, not a badge of approval or a symbol of government authority. The same path is used for the site header, favicon, Apple touch icon and social preview.

- \`/public/brand/mark.svg\` — transparent ink mark
- \`/public/brand/mark-inverse.svg\` — transparent white mark for dark surfaces
- \`/public/brand/mark-square.svg\` — square ink tile
- \`/app/icon.svg\` — Next.js favicon
- \`/app/apple-icon.tsx\` — generated Apple touch icon
- \`/app/opengraph-image.tsx\` — generated 1200 × 630 social preview

Keep a clear area at least the width of one slash around the mark. No gradients, shadows, shields, seals, laurels or chemistry props. At 16px, prioritize the solid two-stroke mark over detail.

## Palette

| Token | Light | Dark | Role |
|---|---|---|---|
| Ink | \`#0B0D10\` | \`#EFF2F5\` | Headings and core text |
| Paper | \`#FAFAFA\` | \`#11161C\` | Page |
| Sheet | \`#FFFFFF\` | \`#181F27\` | Inputs and record surfaces |
| Muted | \`#536070\` | \`#ACB6C2\` | Secondary text |
| Rule | \`#DDE1E6\` | \`#34414D\` | Borders |
| Signal | \`#205CB3\` | \`#8DB9FF\` | Links and focus only |

Do not use red/green rating colors. Site status is factual reachability, not a trust score.

## Typography

Use system sans for interface text and hierarchy. Use the existing monospaced stack for domain names, identifiers and dates. No externally hosted font or tracker is needed. Do not use a decorative serif or futuristic lab typography.

## Editorial and privacy principles

- Keep the full domain wordmark visible; the favicon is a shortcut, not the site title.
- Do not invent registration numbers, case IDs, badges or metrics.
- Do not publish operator identities, contact information or personal metadata in brand graphics.
- Visual anonymity does **not** prevent identification through Git commit metadata, domain registration data, hosting accounts, analytics access or third-party scripts. Review those separately.
- Do not make imagery or color suggest that a listed seller is safe, unsafe, approved, or condemned.
- Preserve methodology, corrections, affiliation disclosures, source links, data behavior and the pre-existing indexing gate.

## Acceptance checklist

- [ ] Favicon recognizable at 16, 32 and 64px.
- [ ] Light and dark themes legible and keyboard focus visible.
- [ ] Header/navigation work on narrow screens.
- [ ] The empty archive never implies that records exist.
- [ ] Domain data, publication rules and search/filter behavior remain unchanged.
- [ ] \`npm run validate\`, \`npm test\`, \`npm run typecheck\`, \`npm run build\` pass.
