import { expect, it } from "vitest";
import { publicBoundary } from "../lib/public-boundary";

const check = publicBoundary([
  { domain: "newexample.org", draft: false },
  { domain: "example.org", draft: true },
]);
const home = '<a href="/site/newexample.org">newexample.org</a>';

it("permits result counts and repeated fragment links for published records", () => {
  expect(check("/", home + '1 of 25 results<a href="/site/newexample.org#sources">Sources</a>')).toEqual([]);
  expect(publicBoundary([])("/", "No published records")).toEqual([]);
});

it("detects stale record lists even when their size matches", () => {
  expect(check("/", home.replace("newexample.org", "other.org"))).toContain("record links differ from published set");
  expect(check("/", home + "<progress max=25>")).toEqual(["editorial progress indicator"]);
});

it("keeps diagnostics free of draft names and response contents", () => {
  expect(check("/dataset", '<script>{"host":"www.EXAMPLE.org"}</script>')).toEqual(["unpublished domain"]);
  expect(check("/site/newexample.org", "example.org")).toEqual([]);
});

it.each(["/site/newexample.org", "/methodology", "/dataset.json", "/sitemap.xml"])(
  "checks offline workspace markers in %s", path => {
    for (const body of ['<ol id="backlog">', '{"drafts_with_issues_by_field":{}}', "remaining_to_25"]) {
      expect(check(path, body)).toEqual(["editorial planning data"]);
    }
  }
);
