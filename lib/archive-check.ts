import type { Source } from "./schema";

type Result =
  | { state: "candidate"; timestamp: string; replay: string }
  | { state: "empty" | "unverified" | "skipped" | "rate-limited" };

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Validate both fresh responses and saved metadata before constructing a replay. */
export function captureDate(timestamp: string): string | null {
  if (!/^\d{14}$/.test(timestamp)) return null;
  const iso = timestamp.replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, "$1-$2-$3T$4:$5:$6.000Z");
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms) || ms > Date.now() || new Date(ms).toISOString() !== iso) return null;
  return iso.slice(0, 10);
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
    if (!captureDate(timestamp)) return { state: "unverified" };
    const replay = "https://web.archive.org/web/" + timestamp + "/" + original.href;
    if (hit.url.replace(/^http:/, "https:") !== replay) return { state: "unverified" };
    return { state: "candidate", timestamp, replay };
  } catch {
    return { state: "unverified" };
  }
}
