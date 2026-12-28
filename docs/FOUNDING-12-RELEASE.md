# Founding twelve: first release handoff

This document is a checklist for the person who reviews the records. It is not approval, a rating, or a statement about the businesses' legal or operational status. Start with the three original research records; they precede the later regulator-led cohort. No record is published by preparing this checklist.

## First wave

| Record file | Existing evidence to inspect | Outstanding editorial work |
| --- | --- | --- |
| [aminoclub.com](../data/sites/aminoclub.com.json) | `terms`, `returns`, `rdap`, `lab-disclosure` | Confirm current status and check date and all four cited disclosure observations. The site-hosted certificate names a lab; review only that disclosure, not the product results or the certificate's authenticity. |
| [biolongevitylabs.com](../data/sites/biolongevitylabs.com.json) | `home`, `contact`, `testing`, `quality-disclosure`, `returns`, `rdap` | Confirm current status and check date, and each of the four cited disclosure observations. Confirm affiliation directly with the operator. |
| [peptidesciences.com](../data/sites/peptidesciences.com.json) | `home`, `rdap` | Re-read the notice in a normal browser. The notice was subsequently reproduced in a rendered browser during release preparation. The four disclosure observations cover that notice only, not other pages. Leave the record in draft if the human reviewer cannot confirm the notice or status. |

## Review each candidate

- [ ] Confirm the actual status (including any redirect), the date checked, and the precise source ID(s). If the evidence supports no definite status, use `unknown` with a dated source explaining the basis; do not equate an access restriction with being offline.
- [ ] Confirm the registry date and all stated facts and disclosures against the cited pages, including any known corrections. Distinguish a named lab from generic testing claims, and a published business address from an independently verified location.
- [ ] Check official public actions and any follow-up. Search coverage may be incomplete; absence of a recorded action does not imply absence of enforcement.
- [ ] Confirm archive availability or retain an accurate archive note; leave unchecked facts unchecked.
- [ ] Confirm the operator's affiliation for this record. If the operator has an ownership or earnings link, use the existing `affiliation` object to describe the relationship honestly. A null field alone is not confirmation of no relationship.
- [ ] Confirm the record contains no private personal data, promotion, unsourced conclusions or suppressed history.
- [ ] **Human reviewer only:** set `last_checked` to the actual review date and cite the supporting source IDs; update the related fields and sources as warranted, then set `draft` to `false` only for records personally checked and approved. Keep all other records in draft. Do not enter reviewer identity or private notes into the public repository.

## Local verification

Run these commands individually from the repository:

```powershell
npm run review:queue
npm run validate
npm test
npm run typecheck
npm run build
npm run smoke:publication
```

Inspect the draft dossiers using `npm run dev` before approval. CI verifies the production surface after approval; it does not verify whether a fact is true. The production sitemap and dataset must contain only the approved records. No indexing change is part of this first release. Continue with the remaining nine records only after the same human review.
