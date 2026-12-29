import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { BrandMark } from "@/components/brand-mark";
import { SearchProvider } from "@/components/search-state";
import { SiteNav } from "@/components/site-nav";
import { REPO_URL, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-10 focus:bg-sheet focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        <header className="masthead border-b border-rule bg-sheet">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 pt-4 pb-1 sm:px-6 sm:py-5">
            <Link href="/" className="wordmark" aria-label={SITE_NAME}>
              <BrandMark />
              <span>
                <span className="wordmark-name">peptides<span className="text-link">.</span>website</span>
                <span className="wordmark-label">PEPTIDE DOMAIN REGISTER</span>
              </span>
            </Link>
            <SiteNav />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 pb-14 pt-7 outline-none sm:px-6 sm:pt-12">
          <SearchProvider>{children}</SearchProvider>
        </main>
        <footer className="border-t border-rule bg-sheet text-sm leading-relaxed text-muted">
          <div className="mx-auto grid max-w-6xl gap-3 px-4 py-7 sm:px-6 lg:grid-cols-2 lg:gap-12">
            <p>
              A listing is not an endorsement, and a missing record is not a clean bill of health.
              For information only; nothing here is legal, medical or purchasing advice.
            </p>
            <p>
              The operator has other business interests in the peptide industry.{" "}
              <Link href="/methodology#disclosure">Read the disclosure</Link>.{" "}
              <Link href="/methodology#privacy">Privacy</Link>.{" "}
              <Link href="/dataset">Dataset guide</Link>.{" "}
              <a href="/dataset.json" download>Download published records (JSON)</a>.{" "}
              <a href={REPO_URL}>Records and code on GitHub</a>.
            </p>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
