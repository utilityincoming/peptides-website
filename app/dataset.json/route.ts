import { publishedDataset } from "@/lib/dataset";

// Build the same public snapshot as the site; never serve drafts, even in dev.
export const dynamic = "force-static";

export function GET() {
  return new Response(JSON.stringify(publishedDataset(), null, 2) + "\n", {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="peptides-website-records.json"',
      "X-Robots-Tag": "noindex",
    },
  });
}
