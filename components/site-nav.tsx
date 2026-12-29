"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Records" },
  { href: "/methodology", label: "Methodology" },
  { href: "/corrections", label: "Corrections" },
];

export function SiteNav() {
  const pathname = usePathname();

  return (
    <nav className="max-sm:w-full" aria-label="Main navigation">
      <ul className="flex flex-wrap items-center gap-x-2 gap-y-1 max-sm:justify-between text-sm sm:gap-x-7">
        {LINKS.map(({ href, label }) => {
          const active = href === "/" ? pathname === "/" || pathname.startsWith("/site/") : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href === "/" ? "/#records" : href}
                aria-current={pathname === href ? "page" : active ? "location" : undefined}
                className={
                  "inline-flex min-h-11 items-center border-b-2 py-2.5 no-underline motion-safe:transition-colors hover:text-ink " +
                  (active
                    ? "border-link font-semibold text-ink"
                    : "border-transparent text-muted")
                }
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
