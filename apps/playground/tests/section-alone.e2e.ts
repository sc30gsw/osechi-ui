import { type Browser, describe } from "@e2e-dev/web";
import { type App, expect } from "e2e";
import { sectionParameter } from "#/src/section-order.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { openHydrated, test } from "#/tests/support/e2e-playground.ts";

const component = "The playground's sections";
const pageOf = (...sections: string[]) =>
  `/?${new URLSearchParams(sections.map((name) => [sectionParameter, name]))}`;

function sectionsShown(browser: Browser): Promise<string[]> {
  return browser.evaluate(() =>
    [...document.querySelectorAll("main > section")].map((section) => section.id),
  );
}

async function sectionsServed(app: App, path: string): Promise<string[]> {
  const html = await (await fetch(new URL(path, app.baseUrl))).text();
  const watched = new Set(["button-states", "badge", "card", "form"]);
  return [...html.matchAll(/<section[^>]* id="([^"]+)"/g)]
    .map(([, id = ""]) => id)
    .filter((id) => watched.has(id));
}

describe("a page asked for some of its sections", () => {
  test(
    "holds those sections alone, in the page's order, as served and once hydrated",
    { tags: ["rule:playground-section-alone"] },
    async ({ app, browser }) => {
      await focusOn(browser, "badge", component, ["section"]);
      await caption(browser, component, "Before: the whole page holds every section.");
      expect((await sectionsShown(browser)).length).toBeGreaterThan(40);
      expect(await sectionsServed(app, "/")).toEqual(["button-states", "badge", "card", "form"]);

      const one = pageOf("BadgeSection");
      expect(await sectionsServed(app, one)).toEqual(["badge"]);
      await openHydrated(app, browser, one);
      await focusOn(browser, "badge", component, ["section"]);
      await caption(browser, component, `After: ${one} holds the Badge section alone.`);
      expect(await sectionsShown(browser)).toEqual(["badge"]);

      const two = pageOf("CardSection", "BadgeSection");
      expect(await sectionsServed(app, two)).toEqual(["badge", "card"]);
      await openHydrated(app, browser, two);
      await focusOn(browser, "badge", component, ["section"]);
      await caption(browser, component, `After: ${two} holds the two sections it names.`);
      expect(await sectionsShown(browser)).toEqual(["badge", "card"]);

      expect((await fetch(new URL(pageOf("NoSection"), app.baseUrl))).status).toBe(500);
    },
  );
});
