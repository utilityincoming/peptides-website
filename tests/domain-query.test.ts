import { describe, expect, it } from "vitest";
import { normalizeQuery } from "../lib/search";

describe("domain search", () => {
  it.each([
    ["  EXam  ", "exam"],
    ["https://www.Example.com.:443/path?value=abc#section", "example.com"],
    ["//www.example.com/path", "example.com"],
    ["example.com/path@other.example", "example.com"],
    ["https://name:secret@example.com/", "example.com"],
    ["sub.example.com:8080", "sub.example.com"],
    ["  ", ""],
  ])("extracts the host or partial domain from %s", (input, host) => {
    expect(normalizeQuery(input)).toBe(host);
  });
});
