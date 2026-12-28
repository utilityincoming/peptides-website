import { describe, expect, it } from "vitest";
import { lookupRegistration } from "../lib/rdap";

const REGISTRY_URL = "https://rdap.registry.example/domain/example.com";

function answer(body: unknown, init: ResponseInit = {}, url = REGISTRY_URL): typeof fetch {
  return async () => {
    const response = new Response(typeof body === "string" ? body : JSON.stringify(body), init);
    Object.defineProperty(response, "url", { value: url });
    return response;
  };
}

const registered = { events: [{ eventAction: "registration", eventDate: "1995-08-14T04:00:00Z" }] };

describe("lookupRegistration", () => {
  it("returns only the date and source, never contact data", async () => {
    const body = { ...registered, entities: [{ roles: ["registrant"], vcardArray: ["vcard", ["Jane Example"]] }] };
    expect(await lookupRegistration("Example.com", answer(body))).toEqual({
      ok: true,
      registeredOn: "1995-08-14",
      sourceUrl: REGISTRY_URL,
    });
  });

  it.each<[string, typeof fetch, RegExp]>([
    ["unregistered domain", answer("", { status: 404 }), /no record of example\.com/],
    ["TLD without RDAP", answer({}, { status: 404 }, "https://rdap.org/domain/example.com"), /No RDAP service is listed for \.com/],
    ["rate limit with a wait", answer("", { status: 429, headers: { "retry-after": "30" } }), /in 30 seconds/],
    ["rate limit without a wait", answer("", { status: 429 }), /Try again later/],
    ["server error", answer("", { status: 503 }), /HTTP 503/],
    ["non-JSON body", answer("<html>"), /not valid JSON/],
    ["no registration event", answer({ events: [] }), /does not publish/],
    ["network failure", async () => { throw new TypeError("fetch failed"); }, /Could not reach/],
    ["timeout", async () => { throw new DOMException("", "TimeoutError"); }, /did not answer in time/],
  ])("explains: %s", async (_name, fetcher, message) => {
    expect(await lookupRegistration("example.com", fetcher)).toEqual({
      ok: false,
      message: expect.stringMatching(message),
    });
  });

  it("rejects a URL without making a request", async () => {
    const never: typeof fetch = async () => { throw new Error("should not be called"); };
    expect(await lookupRegistration("https://example.com/", never)).toMatchObject({
      message: expect.stringMatching(/bare domain/),
    });
  });
});
