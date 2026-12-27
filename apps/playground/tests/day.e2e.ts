import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { dayDates, dayNames, daySectionId, daySettings } from "#/src/sections/day-setups.ts";
import { stableClass } from "../../../packages/core/src/stable-class.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/DaySection.tsx"));

const component = "Day";
const dayRoot = stableClass("Day", "root");

describe("the Day section in a freshly hydrated page", () => {
  test("a press selects a Day and tells it to assistive technology, and a second press clears it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, daySectionId, component);
    const day = inSection(playwrightPage(hydrated), daySectionId).getByRole("button", {
      name: dayNames.chosen,
    });

    await caption(browser, component, "Before: the day is not selected.");
    expect(await day.getAttribute("aria-pressed")).toBe("false");

    await day.click();
    await caption(browser, component, "After: one press selects the day, which fills with blue.");
    await expect.poll(() => day.getAttribute("aria-pressed")).toBe("true");
    expect(await day.getAttribute("data-selected")).toBe("");

    await day.click();
    await expect.poll(() => day.getAttribute("aria-pressed")).toBe("false");
  });

  test("the app's own class and a style prop win over the look of a Day", async ({
    browser,
    hydrated,
    expected,
  }) => {
    await focusOn(browser, daySectionId, component);
    const section = inSection(playwrightPage(hydrated), daySectionId);
    const styleOf = (name: string, property: string) =>
      section
        .getByRole("button", { name })
        .evaluate((day, read) => getComputedStyle(day).getPropertyValue(read), property);

    await caption(browser, component, "The third day has the page's own red class and padding.");
    expect(await styleOf(dayNames.own, "background-color")).toBe("oklch(0.58 0.22 20)");
    expect(await styleOf(dayNames.own, "padding-top")).toBe(expected("--osechi-spacing-md"));
    expect(await styleOf(dayNames.chosen, "padding-top")).toBe("0px");
  });

  test("a Day shows what the app draws for its date in place of its number", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, daySectionId, component);
    const section = inSection(playwrightPage(hydrated), daySectionId);
    const marked = section.getByRole("button", { name: dayNames.marked, exact: true });

    await caption(browser, component, "The 18th has an exclamation mark that the app draws.");
    expect(await marked.locator("strong").getAttribute("title")).toBe(dayDates.marked);
    expect(await marked.textContent()).toBe(dayNames.marked);
  });

  test("a range read from right to left rounds the right corners of its first Day and the left corners of its last", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, daySectionId, component);
    const days = inSection(playwrightPage(hydrated), daySectionId)
      .getByRole("group", { name: dayNames.rightToLeft })
      .getByRole("button");
    const square = await days.evaluateAll((found) =>
      found.map((day) => {
        const { borderTopLeftRadius, borderTopRightRadius } = getComputedStyle(day);
        return [borderTopLeftRadius === "0px", borderTopRightRadius === "0px"];
      }),
    );

    await caption(browser, component, "The range runs from right to left, with square inner ends.");
    expect(square).toEqual([
      [true, false],
      [true, true],
      [false, true],
    ]);
  });

  for (const { name, changes } of daySettings) {
    test(`${name} changes the look of a Day when it is switched on, and gives the look back when it is switched off`, async ({
      browser,
      hydrated,
    }) => {
      await focusOn(browser, daySectionId, component);
      const settings = inSection(playwrightPage(hydrated), daySectionId).getByRole("group", {
        name: dayNames.settings,
      });
      await settings.getByRole("button", { name: dayNames.today }).click();
      const setting = settings.getByRole("checkbox", { name, exact: true });
      const day = settings.locator(`.${dayRoot}`);
      const look = () =>
        day.evaluate((node, read) => getComputedStyle(node).getPropertyValue(read), changes);

      const off = await look();
      await caption(browser, component, `Before: ${name} is off, and ${changes} is ${off}.`);
      await setting.check();
      await expect.poll(look).not.toBe(off);
      await caption(browser, component, `After: ${name} is on, and ${changes} is ${await look()}.`);
      await setting.uncheck();
      await expect.poll(look).toBe(off);
    });
  }
});
