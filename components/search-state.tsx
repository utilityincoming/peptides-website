"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { SiteStatus } from "@/lib/schema";
import type { SortOrder } from "@/lib/summary";

type Filters = { input: string; status: SiteStatus | "all"; sort: SortOrder };
export const INITIAL_FILTERS: Filters = { input: "", status: "all", sort: "domain" };

const SearchContext = createContext<{
  filters: Filters;
  update: (changes: Partial<Filters>) => void;
} | null>(null);

// The shared layout survives internal navigation. Never persist search text or put it in a URL.
export function SearchProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  function update(changes: Partial<Filters>) {
    setFilters((current) => ({ ...current, ...changes }));
  }
  return <SearchContext.Provider value={{ filters, update }}>{children}</SearchContext.Provider>;
}

export function useRecordSearch() {
  const state = useContext(SearchContext);
  if (!state) throw new Error("Record search requires SearchProvider");
  return state;
}
