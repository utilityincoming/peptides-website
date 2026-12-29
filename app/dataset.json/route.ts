import { SITE_URL } from "@/lib/site";
import { publishedDataset, serializeDataset } from "@/lib/dataset";

// Build the same public snapshot as the site; never serve drafts, even in dev.
export const dynamic = "force-static";

export function GET() {
  return new Response(serializeDataset(publishedDataset()), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="peptides-website-records.json"',
      Link: `<${SITE_URL}/dataset.schema.json>; rel="describedby"; type="application/schema+json"`,
      "X-Robots-Tag": "noindex",
    },
  });
}
