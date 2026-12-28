import { type Browser, describe } from "@e2e-dev/web";
import { type App, expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { openHydrated, test as base } from "#/tests/support/e2e-playground.ts";
import { pathOfSections, showsSections } from "#/tests/support/shows-only.ts";

const component = "The playground's sections";
const test = base.extend(showsSections(["BadgeSection"]));

const wholePageTimeout = 30_000;
const watched = new Set(["button-states", "badge", "card", "form"]);

function sectionsShown(browser: Browser): Promise<string[]> {
  return browser.evaluate(() =>
    [...document.querySelectorAll("main > section")].map((section) => section.id),
  );
}

async function sectionsServed(app: App, path: string): Promise<string[]> {
  const html = await (await fetch(new URL(path, app.baseUrl))).text();
  return [...html.matchAll(/<section[^>]* id="([^"]+)"/g)].map(([, id = ""]) => id);
}

describe("a page asked for some of its sections", () => {
  test(
    "holds every section once hydrated when it is asked for none",
    { tags: ["rule:playground-section-alone"], timeout: 2 * wholePageTimeout },
    async ({ app, browser }) => {
      await openHydrated(app, browser, "/", wholePageTimeout);

      expect((await sectionsShown(browser)).length).toBeGreaterThan(40);
    },
  );

  test(
    "holds those sections alone, in the page's order, as served and once hydrated",
    { tags: ["rule:playground-section-alone"] },
    async ({ app, browser }) => {
      const every = await sectionsServed(app, "/");
      expect(every.length).toBeGreaterThan(40);
      expect(every.filter((id) => watched.has(id))).toEqual([
        "button-states",
        "badge",
        "card",
        "form",
      ]);

      const one = pathOfSections(["BadgeSection"]);
      expect(await sectionsServed(app, one)).toEqual(["badge"]);
      await openHydrated(app, browser, one);
      await focusOn(browser, "badge", component, ["section"]);
      await caption(browser, component, `Before: ${one} holds the Badge section alone.`);
      expect(await sectionsShown(browser)).toEqual(["badge"]);

      const two = pathOfSections(["CardSection", "BadgeSection"]);
      expect(await sectionsServed(app, two)).toEqual(["badge", "card"]);
      await openHydrated(app, browser, two);
      await focusOn(browser, "badge", component, ["section"]);
      await caption(browser, component, `After: ${two} holds the two sections it names.`);
      expect(await sectionsShown(browser)).toEqual(["badge", "card"]);

      expect((await fetch(new URL(pathOfSections(["NoSection"]), app.baseUrl))).status).toBe(500);
    },
  );
});
