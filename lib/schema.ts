import { z } from "zod";

/**
 * The shape of one record in data/sites/<domain>.json.
 *
 * This file covers structure only. Editorial rules (sourcing, date order,
 * wording) live in lib/validate.ts.
 */

const DOMAIN_PATTERN = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/;

export const domainSchema = z
  .string()
  .regex(DOMAIN_PATTERN, "must be a lowercase domain such as example.com, with no scheme or path");

const text = z.string().trim().min(1, "must not be empty");
const isoDate = z.iso.date("must be a real date written YYYY-MM-DD");

/** Sites often state only a founding year, so do not force a made-up day. */
const partialDate = z.union(
  [isoDate, z.string().regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/)],
  "must be written YYYY, YYYY-MM or YYYY-MM-DD",
);

/** http(s) only: these values become link targets. */
const httpUrl = z.url({ protocol: /^https?$/, error: "must be an http or https URL" });

const sourceIds = z.array(text);

export const statusSchema = z.enum(["live", "offline", "redirected", "parked", "unknown"]);

/** Record fields whose value is a bare scalar, so their sources sit in fact_sources. */
export const SCALAR_FACTS = [
  "status",
  "last_checked",
  "last_seen_online",
  "redirects_to",
  "registered_on",
  "claimed_since",
] as const;

export const DISCLOSURE_FIELDS = ["legal_entity", "address", "testing_lab", "refund_policy"] as const;

/** Source kinds that can support a public action. */
export const OFFICIAL_SOURCE_KINDS = ["regulator", "court", "official"] as const;

const disclosureSchema = z
  .strictObject({
    result: z.enum(["found", "not_found", "not_checked"]),
    checked_on: isoDate.nullable(),
    source_ids: sourceIds,
  })
  .superRefine((value, ctx) => {
    if (value.result === "not_checked" && value.checked_on !== null) {
      ctx.addIssue({ code: "custom", path: ["checked_on"], message: "must be null when result is not_checked" });
    }
    if (value.result !== "not_checked" && value.checked_on === null) {
      ctx.addIssue({ code: "custom", path: ["checked_on"], message: `is required when result is ${value.result}` });
    }
  });

const sourceSchema = z.strictObject({
  id: text,
  kind: z.enum([...OFFICIAL_SOURCE_KINDS, "other"]),
  url: httpUrl,
  accessed_on: isoDate,
  archive_url: httpUrl.nullable(),
  archive_note: text.nullable(),
});

export const recordSchema = z
  .strictObject({
    domain: domainSchema,
    draft: z.boolean(),
    status: statusSchema,
    /** Null only in drafts: no person has confirmed the status yet. */
    last_checked: isoDate.nullable(),
    last_seen_online: isoDate.nullable(),
    redirects_to: domainSchema.nullable(),
    registered_on: isoDate.nullable(),
    claimed_since: partialDate.nullable(),
    fact_sources: z.strictObject({
      status: sourceIds,
      last_checked: sourceIds,
      last_seen_online: sourceIds,
      redirects_to: sourceIds,
      registered_on: sourceIds,
      claimed_since: sourceIds,
    }),
    affiliation: z.strictObject({ relationship: text, note: text }).nullable(),
    disclosures: z.strictObject({
      legal_entity: disclosureSchema,
      address: disclosureSchema,
      testing_lab: disclosureSchema,
      refund_policy: disclosureSchema,
    }),
    public_actions: z.array(
      z.strictObject({ type: text, issuer: text, date: isoDate, title: text, source_ids: sourceIds }),
    ),
    similar_names: z.array(z.strictObject({ domain: domainSchema, note: text, source_ids: sourceIds })),
    history: z.array(z.strictObject({ date: isoDate, change: text, source_ids: sourceIds })),
    sources: z.array(sourceSchema),
  })
  .superRefine((record, ctx) => {
    if (record.status === "redirected" && record.redirects_to === null) {
      ctx.addIssue({ code: "custom", path: ["redirects_to"], message: "is required when status is redirected" });
    }
    if (record.status !== "redirected" && record.redirects_to !== null) {
      ctx.addIssue({ code: "custom", path: ["redirects_to"], message: "must be null unless status is redirected" });
    }
  });

export type SiteRecord = z.infer<typeof recordSchema>;
export type SiteStatus = z.infer<typeof statusSchema>;
export type Source = SiteRecord["sources"][number];
export type Disclosure = SiteRecord["disclosures"]["address"];
