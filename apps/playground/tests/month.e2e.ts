import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import {
  aboveMonthSettings,
  monthSectionId,
  monthSettings,
  plainMonth,
} from "#/src/sections/month-setups.ts";
import { stableClass } from "../../../packages/core/src/stable-class.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "Month";
const test = base.extend(showsOnly("../src/sections/MonthSection.tsx"));
const dayClass = stableClass(component, "day");
const weekNumberClass = stableClass(component, "weekNumber");

const shownIn = (page: Page) =>
  inSection(page, monthSectionId)
    .locator("table")
    .evaluate(
      (table, [day, weekNumber]) => {
        const days = [...table.querySelectorAll<HTMLElement>(`.${day}`)].filter(
          (each) => getComputedStyle(each).display !== "none",
        );
        const [first] = days;
        if (first === undefined) throw new Error("the month shows no day.");
        const labelOf = (each?: HTMLElement) => each?.getAttribute("aria-label") ?? "";
        return {
          weekday: table.querySelector("th")?.textContent ?? "",
          firstDay: labelOf(first),
          days: days.length,
          disabled: days.filter((each) => each.hasAttribute("disabled")).length,
          weekNumbers: [...table.querySelectorAll(`.${weekNumber}`)]
            .map((cell) => cell.textContent)
            .join(" "),
          tag: first.localName,
          text: first.textContent,
          side: Math.round(first.getBoundingClientRect().width),
          padding: getComputedStyle(first.parentElement ?? first).paddingLeft,
          weekend: days.filter((each) => each.hasAttribute("data-weekend")).length,
          tabStop: labelOf(days.find(({ tabIndex }) => tabIndex === 0)),
        };
      },
      [dayClass, weekNumberClass] as const,
    );

const settingsOf = [
  { above: "DatesProvider", settings: aboveMonthSettings },
  { above: component, settings: monthSettings },
];

describe("the Month section in a freshly hydrated page", () => {
  for (const { above, settings } of settingsOf) {
    for (const { name, shows } of settings) {
      test(`${name} of ${above} changes the month when it is switched on, and gives it back when it is switched off`, async ({
        browser,
        hydrated,
      }) => {
        await focusOn(browser, monthSectionId, component);
        const page = playwrightPage(hydrated);
        const setting = inSection(page, monthSectionId).getByRole("checkbox", {
          name,
          exact: true,
        });
        const shown = () => shownIn(page);

        await caption(browser, component, `Before: ${name} is off.`);
        expect(await shown()).toEqual(plainMonth);

        await setting.check();
        await expect.poll(shown).toEqual({ ...plainMonth, ...shows });
        await caption(
          browser,
          component,
          `After: ${name} is on. ${JSON.stringify(shows).replaceAll(/[{}"]/g, "")}`,
        );

        await setting.uncheck();
        await expect.poll(shown).toEqual(plainMonth);
      });
    }
  }

  test("a press selects a day, and Tab then goes to it", async ({ browser, hydrated }) => {
    await focusOn(browser, monthSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, monthSectionId);
    const day = section.getByRole("button", { name: "14 January 2026", exact: true });

    await caption(browser, component, "Before: no day is selected.");
    expect(await section.locator('table [aria-pressed="true"]').count()).toBe(0);

    await day.click();
    await expect.poll(() => day.getAttribute("aria-pressed")).toBe("true");
    await caption(
      browser,
      component,
      "After: one press selects 14 January, which fills with blue.",
    );

    await section.getByRole("checkbox").last().focus();
    await page.keyboard.press("Tab");
    const focused = () => page.evaluate(() => document.activeElement?.getAttribute("aria-label"));
    expect(await focused()).toBe("14 January 2026");
    await caption(browser, component, "Tab goes from the settings to the selected day.");

    await page.keyboard.press("Shift+Tab");
    expect(await focused()).toBeNull();
  });

  test("a selected day stays selected when the settings of its DatesProvider change", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, monthSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, monthSectionId);

    await section.getByRole("button", { name: "14 January 2026", exact: true }).click();
    await caption(browser, component, "Before: 14 January is selected, in English from Monday.");
    await section.getByRole("checkbox", { name: "locale ja", exact: true }).check();
    await section.getByRole("checkbox", { name: "firstDayOfWeek 0", exact: true }).check();

    const pressed = section.locator('table [aria-pressed="true"]');
    await expect.poll(() => pressed.getAttribute("aria-label")).toBe("14 1月 2026");
    await expect.poll(async () => (await shownIn(page)).weekday).toBe("日");
    await caption(browser, component, "After: the same day, in Japanese from Sunday.");
  });
});
