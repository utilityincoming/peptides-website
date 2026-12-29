/** Match the host only, without resolving the URL or sending a request. */
export function normalizeQuery(input: string): string {
  const authority = input.trim().toLowerCase()
    .replace(/^(?:[a-z]+:)?\/\//, "")
    .split(/[/?#]/, 1)[0] ?? "";
  return authority.slice(authority.lastIndexOf("@") + 1)
    .replace(/:.*/, "")
    .replace(/^www\./, "")
    .replace(/\.$/, "");
}
