import { expect, it } from "vitest";
import { auditPublicLinks } from "../lib/public-links";

function audit(html: string) {
  return auditPublicLinks(new Map([
    ["/", html],
    ["/dataset", '<h2 id="file-info">Download</h2>'],
  ]), ["/dataset.json"]);
}

it("resolves local references, encoded fragments and known downloads", () => {
  expect(audit(`<main id="main"><a href="#main">Skip</a>
    <a href="/dataset?view=1#file%2Dinfo">Guide</a>
    <a href='https://peptides.website/dataset.json'>Data</a></main>`))
    .toEqual({ checked: 3, issues: [] });
});

it("ignores external links, comments and script text", () => {
  expect(audit(`<a href="https://example.com/path">External</a>
    <!-- <a href="/bad"> --> <script>const t = '<a href="/bad">';</script>`))
    .toEqual({ checked: 0, issues: [] });
});

it.each([
  ['<a href="/unknown?private=1">', "unknown internal path"],
  ['<a href="/dataset#missing">', "missing fragment"],
  ['<a href="#%xy">', "malformed fragment"],
  ['<div id="a"></div><p id="a">', "duplicate ID"],
  ['<a href="http://peptides.website/">', "unexpected scheme"],
  ['<a href="https://private@example.com/">', "invalid link"],
])("reports a failure without logging the target %s", (html, reason) => {
  const { issues } = audit(html);
  expect(issues).toHaveLength(1);
  expect(issues[0]).toContain(reason);
  expect(issues[0]).not.toContain("private");
});
