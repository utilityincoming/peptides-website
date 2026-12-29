import type { MetadataRoute } from "next";
import { getRecords } from "@/lib/records";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...["/", "/dataset", "/methodology", "/corrections"].map((path) => ({ url: `${SITE_URL}${path}` })),
    ...getRecords(undefined, false).map((record) => ({
      url: `${SITE_URL}/site/${record.domain}`,
      lastModified: record.last_checked ?? undefined,
    })),
  ];
}
