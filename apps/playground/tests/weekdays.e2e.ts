import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import {
  plainWeekdays,
  providerSettings,
  rowSettings,
  weekdaysSectionId,
} from "#/src/sections/weekdays-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/WeekdaysSection.tsx"));

const shownIn = (page: Page) =>
  inSection(page, weekdaysSectionId)
    .locator("tr")
    .evaluate((row) => {
      const cells = [...row.children];
      const [first] = cells;
      if (first === undefined) throw new Error("the row has no cell.");
      return {
        names: cells.map((cell) => cell.textContent),
        fontSize: getComputedStyle(first).fontSize,
        tag: first.localName,
      };
    });

const settingsOf = [
  { component: "DatesProvider", settings: providerSettings },
  { component: "WeekdaysRow", settings: rowSettings },
];

describe("the weekdays section in a freshly hydrated page", () => {
  for (const { component, settings } of settingsOf) {
    for (const { name, shows } of settings) {
      test(`${name} of ${component} changes the weekdays when it is switched on, and gives them back when it is switched off`, async ({
        browser,
        hydrated,
      }) => {
        await focusOn(browser, weekdaysSectionId, component);
        const page = playwrightPage(hydrated);
        const section = inSection(page, weekdaysSectionId);
        const setting = section.getByRole("checkbox", { name, exact: true });
        const shown = () => shownIn(page);

        await caption(browser, component, `Before: ${name} is off.`);
        expect(await shown()).toEqual(plainWeekdays);

        await setting.check();
        await expect.poll(shown).toEqual({ ...plainWeekdays, ...shows });
        await caption(
          browser,
          component,
          `After: ${name} is on. ${JSON.stringify(shows).replaceAll(/[{}"[\]]/g, "")}`,
        );

        await setting.uncheck();
        await expect.poll(shown).toEqual(plainWeekdays);
      });
    }
  }

  test("the row's own locale wins over the locale of its DatesProvider", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, weekdaysSectionId, "DatesProvider");
    const page = playwrightPage(hydrated);
    const section = inSection(page, weekdaysSectionId);
    const names = async () => (await shownIn(page)).names.at(0);

    await section.getByRole("checkbox", { name: "locale ja", exact: true }).check();
    await expect.poll(names).toBe("月");
    await caption(browser, "DatesProvider", "Before: the provider's locale is Japanese.");

    await section.getByRole("checkbox", { name: "own locale fr", exact: true }).check();
    await expect.poll(names).toBe("lu");
    await caption(browser, "WeekdaysRow", "After: the row's own locale, French, wins.");
  });
});
