import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  dateLevelNames,
  dateLevelSettings,
  dateLevelsSectionId,
  longLabels,
} from "#/src/sections/date-levels-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";

const component = "MonthLevel, YearLevel and DecadeLevel";

describe("the date levels section in a freshly hydrated page", () => {
  test("the label goes up from a month to its year and its ten years, and a press on a year and a month comes back down", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dateLevelsSectionId, component);
    const browsed = inSection(playwrightPage(hydrated), dateLevelsSectionId).getByRole("group", {
      name: dateLevelNames.browsed,
    });
    const label = browsed.locator("[data-level-control]");
    const press = (name: string) => browsed.getByRole("button", { name, exact: true }).click();

    expect(await label.textContent()).toBe("March 2026");
    await caption(browser, component, "Before: a month with its header.");

    await press("Next");
    await expect.poll(() => label.textContent()).toBe("April 2026");
    await press("20 April 2026");
    await expect
      .poll(() => browsed.getByLabel(dateLevelNames.chosen).textContent())
      .toBe("2026-04-20");
    await caption(
      browser,
      component,
      "The right arrow turned to April, and a press chose the 20th.",
    );

    await press("April 2026");
    await expect.poll(() => label.textContent()).toBe("2026");
    await caption(browser, component, "A press on the label went up to the year.");

    await press("2026");
    await expect.poll(() => label.textContent()).toBe("2020 – 2029");
    expect(await label.evaluate((shown) => shown.localName)).toBe("div");
    await caption(browser, component, "Another one went up to the ten years, the last level.");

    await press("2028");
    await expect.poll(() => label.textContent()).toBe("2028");
    await press("Jun");
    await expect.poll(() => label.textContent()).toBe("June 2028");
    await caption(browser, component, "A press on 2028 and one on Jun came down to June 2028.");
  });

  test("a change of the provider's locale renames the label and the table at once", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dateLevelsSectionId, component);
    const section = inSection(playwrightPage(hydrated), dateLevelsSectionId);
    const browsed = section.getByRole("group", { name: dateLevelNames.browsed });
    const japanese = section.getByRole("checkbox", { name: dateLevelNames.japanese, exact: true });

    await japanese.click();
    await expect.poll(() => browsed.locator("[data-level-control]").textContent()).toBe("3月 2026");
    expect(await browsed.locator("th").first().textContent()).toBe("月");
    await caption(browser, component, "The label and the weekdays are in Japanese.");
    await japanese.click();
    await expect
      .poll(() => browsed.locator("[data-level-control]").textContent())
      .toBe("March 2026");
  });

  test("the app's own class on a part of the header and a style prop win over the look of a YearLevel", async ({
    browser,
    hydrated,
    expected,
  }) => {
    await focusOn(browser, dateLevelsSectionId, component);
    const own = inSection(playwrightPage(hydrated), dateLevelsSectionId).getByRole("group", {
      name: dateLevelNames.own,
    });
    await caption(
      browser,
      component,
      "The app gave this label a red background and the level a padding.",
    );
    expect(await own.evaluate((root) => getComputedStyle(root).paddingTop)).toBe(
      expected("--osechi-spacing-md"),
    );
    expect(
      await own
        .locator("[data-level-control]")
        .evaluate((level) => getComputedStyle(level).backgroundColor),
    ).toBe("oklch(0.58 0.22 20)");
  });

  test("the formats of the label and of the list write both longer when they are switched on, and give them back when they are switched off", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dateLevelsSectionId, component);
    const settings = inSection(playwrightPage(hydrated), dateLevelsSectionId).getByRole("group", {
      name: dateLevelNames.settings,
    });
    const long = settings.getByRole("checkbox", { name: dateLevelNames.longLabels, exact: true });
    const shown = () =>
      settings
        .locator(":scope > div")
        .evaluateAll((levels) =>
          levels.map((level) =>
            [level.querySelector("[data-level-control]"), level.querySelector("td button")].map(
              (element) => element?.textContent,
            ),
          ),
        );
    const short = [
      ["March 2026", "23"],
      ["2026", "Jan"],
      ["2026", "Q1"],
      ["2020 – 2029", "2020"],
    ];

    expect(await shown()).toEqual(short);
    await caption(browser, component, "Before: each level writes its usual labels.");
    await long.click();
    await expect
      .poll(shown)
      .toEqual([
        [...longLabels.month.shows, "23"],
        longLabels.year.shows,
        longLabels.quarter.shows,
        longLabels.decade.shows,
      ]);
    await caption(browser, component, "After: the app's formats write longer ones.");
    await long.click();
    await expect.poll(shown).toEqual(short);
  });

  for (const { name } of dateLevelSettings) {
    test(`${name} changes all four levels when it is switched on, and gives them back when it is switched off`, async ({
      browser,
      hydrated,
    }) => {
      await focusOn(browser, dateLevelsSectionId, component);
      const settings = inSection(playwrightPage(hydrated), dateLevelsSectionId).getByRole("group", {
        name: dateLevelNames.settings,
      });
      const setting = settings.getByRole("checkbox", { name, exact: true });
      const shown = () =>
        settings.locator(":scope > div").evaluateAll((levels) =>
          levels.map((level) =>
            [level, ...level.querySelectorAll("div, table, td, button")]
              .map((element) => {
                const { width, height } = element.getBoundingClientRect();
                return `${width} x ${height} ${element.matches(":disabled")}`;
              })
              .join(),
          ),
        );
      const before = await shown();
      expect(before).toHaveLength(4);
      await caption(browser, component, `Before: ${name} is not chosen.`);
      await setting.click();
      await expect
        .poll(async () => {
          const after = await shown();
          return after.map((level, index) => level !== before[index]);
        })
        .toEqual([true, true, true, true]);
      await caption(browser, component, `After: ${name} changed all four levels.`);
      await setting.click();
      await expect.poll(shown).toEqual(before);
    });
  }
});
