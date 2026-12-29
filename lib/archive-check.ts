import type { Source } from "./schema";

type Result =
  | { state: "candidate"; timestamp: string; replay: string }
  | { state: "empty" | "unverified" | "skipped" | "rate-limited" };

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Only exact, timestamped matches go to the manual queue. Never fetch the replay. */
export async function checkArchive(source: Source, fetcher: typeof fetch = fetch): Promise<Result> {
  const original = new URL(source.url);
  if (!["http:", "https:"].includes(original.protocol) || original.username || original.password || original.search) {
    return { state: "skipped" };
  }
  original.hash = "";
  const endpoint = new URL("https://archive.org/wayback/available");
  endpoint.searchParams.set("url", original.href);
  endpoint.searchParams.set("timestamp", source.accessed_on.replaceAll("-", ""));
  try {
    const response = await fetcher(endpoint, { redirect: "error", signal: AbortSignal.timeout(12000) });
    if (response.status === 429) return { state: "rate-limited" };
    if (!response.ok) return { state: "unverified" };
    const data: unknown = await response.json();
    if (!object(data) || data.url !== original.href || !object(data.archived_snapshots)) return { state: "unverified" };
    const snapshots = data.archived_snapshots;
    if (Object.keys(snapshots).length === 0) return { state: "empty" };
    const hit = snapshots.closest;
    if (!object(hit) || hit.available !== true || hit.status !== "200" ||
        typeof hit.timestamp !== "string" || typeof hit.url !== "string") return { state: "unverified" };
    const { timestamp } = hit;
    const iso = timestamp.replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, "$1-$2-$3T$4:$5:$6.000Z");
    if (!/^\d{14}$/.test(timestamp) || new Date(iso).toISOString() !== iso || Date.parse(iso) > Date.now()) {
      return { state: "unverified" };
    }
    const replay = "https://web.archive.org/web/" + timestamp + "/" + original.href;
    if (hit.url.replace(/^http:/, "https:") !== replay) return { state: "unverified" };
    return { state: "candidate", timestamp, replay };
  } catch {
    return { state: "unverified" };
  }
}
