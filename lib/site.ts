import type { Metadata } from "next";

export const SITE_NAME = "peptides.website";
export const SITE_URL = "https://peptides.website";
export const REPO_URL = "https://github.com/utilityincoming/peptides-website";

/** Shared by page metadata and robots.txt. Exclude development and preview builds. */
export function isSitePublic(): boolean {
  const deployment = process.env.VERCEL_ENV;
  return process.env.SITE_PUBLIC === "true" && process.env.NODE_ENV !== "development" &&
    (deployment === undefined || deployment === "production");
}

export function pageMetadata(page: { title: string; description: string; path: string; draft?: boolean }): Metadata {
  const allowed = isSitePublic() && !page.draft;
  const canonical = new URL(page.path, SITE_URL);
  if (canonical.origin !== SITE_URL || canonical.search || canonical.hash || canonical.username || canonical.password) {
    throw new Error("Expected an internal canonical page without query parameters or fragments");
  }
  return {
    title: page.title,
    description: page.description,
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      images: [{
        url: SITE_URL + "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Peptide website records on " + SITE_NAME,
      }],
      url: canonical.href,
      title: page.title,
      description: page.description,
    },
    alternates: { canonical: canonical.href },
    robots: { index: allowed, follow: allowed },
  };
}
