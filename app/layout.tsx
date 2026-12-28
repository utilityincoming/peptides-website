import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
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
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:bg-sheet focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        <header className="border-b border-rule-strong bg-sheet">
          <div className="mx-auto flex max-w-5xl flex-wrap items-baseline justify-between gap-x-6 px-4 py-2">
            <Link href="/" className="py-1 font-mono font-semibold text-ink no-underline hover:underline">
              {SITE_NAME}
            </Link>
            <nav aria-label="Main">
              <ul className="flex gap-5">
                <li><Link href="/" className="inline-block py-1">Records</Link></li>
                <li><Link href="/methodology" className="inline-block py-1">Methodology</Link></li>
                <li><Link href="/corrections" className="inline-block py-1">Corrections</Link></li>
              </ul>
            </nav>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 outline-none">
          {children}
        </main>
        <footer className="border-t border-rule text-sm text-muted">
          <div className="mx-auto max-w-5xl space-y-1 px-4 py-4">
            <p>
              A listing is not an endorsement, and a missing record is not a clean bill of health. For information
              only; nothing here is legal, medical or purchasing advice.
            </p>
            <p>
              The operator has other business interests in the peptide industry.{" "}
              <Link href="/methodology#disclosure">Read the disclosure</Link>.{" "}
              <Link href="/methodology#privacy">Privacy</Link>.{" "}
              <a href={REPO_URL}>Records and code on GitHub</a>.
            </p>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
