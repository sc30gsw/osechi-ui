import type { Browser } from "@e2e-dev/web";
import { expect } from "e2e";
import { colorSchemeId, playgroundColorSchemeKey } from "#/src/sections/color-scheme-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "ColorSchemeScript";
const clientScript = "**/assets/**/*.js";
const prePaintScript = /<script[^>]*\sdata-osechi-script[^>]*>[^<]*<\/script>/g;
const theBlockedClientScript =
  /^error: <script type="module" nonce="[^"]*" src="\/assets\/[^"]+\.js" async=""><\/script> did not load$/;

const test = base.extend(showsOnly("../src/sections/ColorSchemeSection.tsx")).extend({
  reportsToTheConsole: async ({ platform: _platform }, use) => {
    await use(theBlockedClientScript);
  },
});

function shownScheme(browser: Browser) {
  return browser.evaluate(() => ({
    attribute: document.documentElement.getAttribute("data-osechi-color-scheme"),
    page: getComputedStyle(document.body).backgroundColor,
  }));
}

test("a visitor who chose the dark scheme gets a dark page before any script of the app runs, and without the pre-paint script a light one", async ({
  hydrated,
}) => {
  const page = playwrightPage(hydrated);
  await hydrated.emulateMedia({ colorScheme: "light" });
  await focusOn(hydrated, colorSchemeId, component);
  await caption(
    hydrated,
    component,
    "A visitor on a light system. Nothing is stored, so the page is light.",
  );
  const light = await shownScheme(hydrated);
  await hydrated.evaluate((key) => {
    localStorage.setItem(key, "dark");
    return null;
  }, playgroundColorSchemeKey);
  await hydrated.route(clientScript, (route) => route.abort());

  const removed: number[] = [];
  await page.route(page.url(), async (route) => {
    const response = await route.fetch();
    const html = await response.text();
    removed.push(html.match(prePaintScript)?.length ?? 0);
    await route.fulfill({ response, body: html.replaceAll(prePaintScript, "") });
  });
  await hydrated.reload();
  await focusOn(hydrated, colorSchemeId, component);
  await caption(
    hydrated,
    component,
    "Before: the visitor stored dark and reloads a page without the pre-paint script. The app's own scripts are blocked, so the page stays light.",
  );
  const without = await shownScheme(hydrated);
  expect(removed, "the scripts that carry data-osechi-script").toEqual([1]);
  expect(without, "without the script").toEqual({ attribute: "auto", page: light.page });

  await page.unroute(page.url());
  await hydrated.reload();
  await focusOn(hydrated, colorSchemeId, component);
  await caption(
    hydrated,
    component,
    "After: the same reload with the pre-paint script. The app's scripts are still blocked, and the page is dark from its first paint.",
  );
  const withScript = await shownScheme(hydrated);
  expect(withScript.attribute, "with the script").toBe("dark");
  expect(withScript.page, "the page's colour").not.toBe(light.page);
});
