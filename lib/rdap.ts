import { domainSchema } from "./schema";

const RDAP_BASE = "https://rdap.org/domain/";
const TIMEOUT_MS = 15_000;
/** rdap.org answers 403 to Node's default user agent, so say what this is. */
const USER_AGENT = "rdap-registration-date-lookup/1.0";

export type RdapResult =
  | { ok: true; registeredOn: string; sourceUrl: string }
  | { ok: false; message: string };

/**
 * Look up a domain's registration date.
 *
 * RDAP responses can include registrant and contact details. Only the
 * registration event is read from the body; nothing else leaves this function.
 */
export async function lookupRegistration(input: string, fetcher: typeof fetch = fetch): Promise<RdapResult> {
  const parsed = domainSchema.safeParse(input.trim().toLowerCase());
  if (!parsed.success) {
    return { ok: false, message: "Give a bare domain such as example.com, with no scheme or path." };
  }
  const domain = parsed.data;
  const requestUrl = `${RDAP_BASE}${domain}`;

  let response: Response;
  try {
    response = await fetcher(requestUrl, {
      headers: { accept: "application/rdap+json", "user-agent": USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return {
      ok: false,
      message: timedOut ? "The RDAP service did not answer in time." : "Could not reach the RDAP service.",
    };
  }

  // rdap.org redirects to the registry, so the final URL is the real source.
  const sourceUrl = response.url || requestUrl;

  if (response.status === 404) {
    const answeredByRdapOrg = new URL(sourceUrl).hostname === "rdap.org";
    return {
      ok: false,
      message: answeredByRdapOrg
        ? `No RDAP service is listed for .${domain.split(".").at(-1)}. Check that registry's own website.`
        : `The registry has no record of ${domain}. Use the registered domain, without a subdomain.`,
    };
  }
  if (response.status === 429) {
    const wait = response.headers.get("retry-after");
    return {
      ok: false,
      message: `Rate limited. Try again ${wait && /^\d+$/.test(wait) ? `in ${wait} seconds` : "later"}.`,
    };
  }
  if (!response.ok) return { ok: false, message: `The RDAP service answered with HTTP ${response.status}.` };

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { ok: false, message: "The RDAP service sent a response that is not valid JSON." };
  }
  const registeredOn = registrationDate(body);
  if (!registeredOn) return { ok: false, message: `The registry does not publish a registration date for ${domain}.` };
  return { ok: true, registeredOn, sourceUrl };
}

function registrationDate(body: unknown): string | null {
  const events = (body as { events?: unknown } | null)?.events;
  if (!Array.isArray(events)) return null;
  const event = events.find((item) => item?.eventAction === "registration");
  const date = new Date(typeof event?.eventDate === "string" ? event.eventDate : Number.NaN);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}
