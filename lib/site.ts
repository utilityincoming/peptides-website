import type { Metadata } from "next";

export const SITE_NAME = "peptides.website";
export const SITE_URL = "https://peptides.website";
export const REPO_URL = "https://github.com/utilityincoming/peptides-website";

/** Read at build time. Search engines are kept out unless this is exactly "true". */
export function isSitePublic(): boolean {
  return process.env.SITE_PUBLIC === "true";
}

export function pageMetadata(page: { title: string; description: string; path: string }): Metadata {
  const allowed = isSitePublic();
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: page.path },
    robots: { index: allowed, follow: allowed },
  };
}
