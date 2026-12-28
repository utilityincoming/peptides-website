import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { BrandMark } from "@/components/brand-mark";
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
        <header className="border-b border-rule bg-sheet">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-3">
            <div className="flex min-w-0 items-center gap-4">
              <Link
                href="/"
                className="flex shrink-0 items-center gap-2 text-ink no-underline hover:text-ink"
              >
                <BrandMark className="h-7 w-7" />
                <span className="text-lg font-bold tracking-tight sm:text-xl">{SITE_NAME}</span>
              </Link>
              <span aria-hidden="true" className="hidden h-7 w-px bg-rule-strong sm:block" />
              <span className="hidden text-[0.65rem] font-semibold tracking-[0.16em] text-muted sm:block">
                PEPTIDE DOMAIN REGISTER
              </span>
            </div>
            <SiteNav />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-5 pb-12 pt-10 outline-none sm:pt-14">
          {children}
        </main>
        <footer className="border-t border-rule text-sm text-muted">
          <div className="mx-auto max-w-6xl space-y-1 px-5 py-5">
            <p>
              A listing is not an endorsement, and a missing record is not a clean bill of health.
              For information only; nothing here is legal, medical or purchasing advice.
            </p>
            <p>
              The operator has other business interests in the peptide industry.{" "}
              <Link href="/methodology#disclosure">Read the disclosure</Link>.{" "}
              <Link href="/methodology#privacy">Privacy</Link>.{" "}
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
