import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { dayNames, daySectionId } from "#/src/sections/day-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";

const component = "Day";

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
});
