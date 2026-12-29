// CI runs this file from a temporary directory with browser-only test dependencies.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import axe from "axe-core";

const baseURL = "http://127.0.0.1:3301";
const response = await fetch(baseURL + "/dataset.json");
assert(response.ok);
const { records } = await response.json();
const routes = ["/", "/dataset", "/methodology", "/corrections"];
if (records.length) routes.push("/site/" + records[0].domain);
const browser = await chromium.launch({ channel: "chrome" });
const failures = [];

async function checkAccess(page, label) {
  await page.addScriptTag({ content: axe.source });
  const violations = await page.evaluate(async () => {
    const { violations } = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    });
    return violations.map(({ id, nodes }) => [id, nodes.slice(0, 3).map((node) => node.target)]);
  });
  if (violations.length) failures.push([label, violations]);
}

try {
  for (const width of [320, 390, 768, 1088, 1440]) {
    const page = await browser.newPage({
      baseURL, viewport: { width, height: 844 }, hasTouch: width < 768,
      colorScheme: width === 390 || width === 1440 ? "dark" : "light",
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(6000);
    const requests = [];
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== baseURL) return route.abort();
      requests.push(url.pathname);
      return route.continue();
    });
    page.on("pageerror", (error) => failures.push([width, error.message]));
    for (const path of routes) {
      await page.goto(path);
      const label = width + " " + path;
      if (path === "/") {
        await page.keyboard.press("Tab");
        assert(await page.locator('a[href="#main"]:focus').count(), label + " skip link");
        await page.keyboard.press("Enter");
        await page.locator("#main:focus").waitFor();
        if (records.length) {
          await page.locator(".register-table").scrollIntoViewIfNeeded();
          await page.waitForLoadState("networkidle");
          assert(!requests.some((name) => name.startsWith("/site/")), label + " prefetched a record");
          const search = page.locator("#domain-search");
          const options = page.locator("#record-options");
          const toggle = page.locator(".filter-toggle");
          if (width < 768) {
            assert(await options.isHidden(), label + " options should start collapsed");
            await toggle.focus();
            await page.keyboard.press("Enter");
            assert(await options.isVisible(), label + " keyboard filter expansion");
            await page.selectOption("#sort-order", "checked");
            await toggle.click();
            assert(await options.isHidden());
            assert((await toggle.innerText()).includes("Last checked"));
          } else {
            assert(await options.isVisible() && await toggle.isHidden());
          }
          const row = page.locator(".register-table tbody").first();
          const domain = await row.locator(".record-domain").innerText();
          const record = records.find((r) => r.domain === domain);
          assert(record);
          assert.equal(await row.getByRole("link", { name: "Open record for " + domain }).getAttribute("href"), "/site/" + domain);
          assert((await row.locator('a[href$="#sources"]').innerText()).startsWith(record.sources.length + " "));
          await search.fill("no-match.invalid");
          await page.locator('a[href="/corrections#proposal"]').waitFor();
          await search.press("Enter");
          await page.locator('[role="status"]:focus').waitFor();
          await page.getByRole("button", { name: "Reset search and sort" }).click();
          assert.equal(await page.inputValue("#sort-order"), "domain");
          assert(await search.evaluate((el) => el === document.activeElement), label + " reset focus");
        }
      }
      if (path.startsWith("/site/")) {
        const summary = page.locator(".record-summary");
        assert(await summary.isVisible());
        const entries = page.locator(".record-timeline li");
        assert.equal(await entries.count(), records[0].history.length);
        if (records[0].history.length) {
          await page.getByRole("link", { name: "Latest history entry" }).focus();
          await page.keyboard.press("Enter");
          await page.locator(".record-timeline li:last-child:focus").waitFor();
          const cite = entries.last().locator(".citation").first();
          const id = await cite.getAttribute("id");
          await cite.focus();
          await page.keyboard.press("Enter");
          const back = page.locator(`.source-entry:focus a[href="#${id}"]`);
          await back.focus();
          await page.keyboard.press("Enter");
          await page.locator("#" + id + ":focus").waitFor();
        }
        const link = page.locator('.record-nav a[href="#sources"]');
        await link.focus();
        await page.keyboard.press("Enter");
        await page.locator("#sources:focus").waitFor();
        await page.emulateMedia({ media: "print" });
        assert(await summary.isVisible() && await page.locator(".record-actions").isHidden());
        if (records[0].history.length) assert(await entries.last().locator("time").isVisible());
        await page.emulateMedia({ media: "screen" });
      }
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label + " overflow");
      if (width === 320 || width === 1440) await checkAccess(page, label);
    }
    if (width === 320 && records.length) {
      await page.emulateMedia({ forcedColors: "active" });
      await page.goto("/");
      await page.locator("#domain-search").focus();
      assert(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== "none"));
      await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Enlarged text overflow");
    }
    await page.close();
    console.log("Checked public UI at", width);
  }
  if (records.length) {
    const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
    await page.goto("/");
    assert(await page.locator(".register-search").isHidden());
    assert.equal(await page.locator(".register-table tbody").count(), records.length);
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
