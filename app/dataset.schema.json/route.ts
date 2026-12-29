import { datasetSchema } from "@/lib/dataset-schema";

export const dynamic = "force-static";

export function GET() {
  return new Response(JSON.stringify(datasetSchema(), null, 2) + "\n", {
    headers: {
      "Content-Type": "application/schema+json; charset=utf-8",
      "X-Robots-Tag": "noindex",
    },
  });
}
