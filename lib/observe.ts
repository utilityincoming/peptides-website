import { Resolver } from "node:dns/promises";
import { request } from "node:https";
import { isIPv4 } from "node:net";
import { domainSchema, type Source } from "./schema";

export type HeadResponse = { status: number; location?: string };
type Resolve = (domain: string) => Promise<string[]>;
type Head = (domain: string, address: string) => Promise<HeadResponse>;

export type Observation = {
  domain: string;
  observed_at: string;
  signal: "http_response" | "no_public_ipv4" | "dns_error" | "network_error";
  https_head_status: number | null;
  redirect_host: string | null;
};

/** Conservatively refuse nonpublic/special-use IPv4 ranges. No IPv6 probing. */
export function isPublicIPv4(address: string): boolean {
  if (!isIPv4(address)) return false;
  const [a, b, c] = address.split(".").map(Number) as [number, number, number, number];
  return !(a === 0 || a === 10 || a === 127 || a >= 224
    || (a === 100 && b >= 64 && b <= 127)
    || (a === 169 && b === 254)
    || (a === 172 && b >= 16 && b <= 31)
    || (a === 192 && (b === 0 || b === 168 || (b === 88 && c === 99)))
    || (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100)))
    || (a === 203 && b === 0 && c === 113));
}

/** Never emit location paths, query strings, fragments or URL credentials. */
export function redirectHost(domain: string, location?: string): string | null {
  if (!location) return null;
  try {
    const url = new URL(location, `https://${domain}/`);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
    return domainSchema.safeParse(url.hostname).success ? url.hostname : null;
  } catch {
    return null;
  }
}

async function resolvePublicCandidates(domain: string): Promise<string[]> {
  const resolver = new Resolver({ timeout: 4000, tries: 1 });
  return resolver.resolve4(domain);
}

/** Connect only to the checked numeric IP; TLS and Host still use the domain.
 * Never follow a redirect or read response bodies. No cookies or auth.
 */
async function head(domain: string, address: string, path = "/"): Promise<HeadResponse> {
  return new Promise((resolve, reject) => {
    const req = request({
      hostname: address,
      servername: domain,
      port: 443,
      path,
      method: "HEAD",
      agent: false,
      rejectUnauthorized: true,
      headers: { Host: domain },
    }, (res) => {
      const status = res.statusCode;
      const location = res.headers.location;
      if (status === undefined) reject(new Error("No HTTP response"));
      else resolve({ status, location });
      res.destroy();
    });
    const deadline = setTimeout(() => req.destroy(new Error("Timed out")), 8000);
    req.once("close", () => clearTimeout(deadline));
    req.once("error", reject);
    req.end();
  });
}

/** A transport observation, never a proposed editorial status or record edit. */
export async function observeDomain(
  domain: string,
  resolve: Resolve = resolvePublicCandidates,
  probe: Head = head,
): Promise<Observation> {
  domainSchema.parse(domain);
  const base = { domain, observed_at: new Date().toISOString(), https_head_status: null, redirect_host: null };
  let addresses: string[];
  try {
    addresses = await resolve(domain);
  } catch {
    return { ...base, signal: "dns_error" };
  }
  // Fail closed for missing or mixed public/private answers.
  if (!addresses.length || addresses.some((address) => !isPublicIPv4(address))) {
    return { ...base, signal: "no_public_ipv4" };
  }
  try {
    const response = await probe(domain, addresses[0]!);
    return {
      ...base,
      signal: "http_response",
      https_head_status: response.status,
      redirect_host: [301, 302, 303, 307, 308].includes(response.status) ? redirectHost(domain, response.location) : null,
    };
  } catch {
    return { ...base, signal: "network_error" };
  }
}

/** Read only a recorded HTTPS path. Keep URLs, headers and redirects out of the report. */
export async function observeCitation(
  source: Source,
  target: "source" | "archive",
  resolve: Resolve = resolvePublicCandidates,
  probe: (domain: string, address: string, path: string) => Promise<HeadResponse> = head,
) {
  const raw = target === "source" ? source.url : source.archive_url;
  const skipped = { observed_at: new Date().toISOString(), signal: "skipped", https_head_status: null };
  if (!raw || source.id === "rdap" || /(?:^|[./-])rdap(?:[./-]|$)/i.test(source.url)) return skipped;
  const url = URL.parse(raw);
  if (!url || url.protocol !== "https:" || url.username || url.password || url.search || url.port ||
      !domainSchema.safeParse(url.hostname).success || url.pathname.startsWith("//")) return skipped;
  const { observed_at, signal, https_head_status } = await observeDomain(
    url.hostname, resolve, (domain, address) => probe(domain, address, url.pathname),
  );
  return { observed_at, signal, https_head_status };
}
