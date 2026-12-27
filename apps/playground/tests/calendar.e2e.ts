import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { calendarNames, calendarSectionId } from "#/src/sections/calendar-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";

const component = "Calendar";

function calendarOf(browser: Browser, name: keyof typeof calendarNames) {
  const group = inSection(playwrightPage(browser), calendarSectionId).getByRole("group", {
    name: calendarNames[name],
  });
  const labels = group.locator("[data-level-control]");
  return {
    group,
    shows: (...texts: readonly string[]) =>
      expect.poll(() => labels.allTextContents()).toEqual([...texts]),
    press: (button: string) => group.getByRole("button", { name: button, exact: true }).click(),
    focusIsOn: (button: string) =>
      expect
        .poll(() =>
          group
            .getByRole("button", { name: button, exact: true })
            .evaluateAll((all) => all.some((each) => each.matches(":focus"))),
        )
        .toBe(true),
  };
}

describe("the calendar section in a freshly hydrated page", () => {
  test("a calendar goes up from the days to the years and down to a day, and the focus goes along", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, calendarSectionId, component);
    const { group, shows, press, focusIsOn } = calendarOf(browser, "own");
    await shows("March 2026");
    await caption(browser, component, "Before: the days of March 2026.");
    await press("March 2026");
    await shows("2026");
    await focusIsOn("2026");
    await caption(
      browser,
      component,
      "After: the label led to the months of 2026, and has the focus.",
    );
    await press("2026");
    await shows("2020 – 2029");
    await focusIsOn("2026");
    await caption(browser, component, "It led to the years. The focus is on 2026, in the grid.");
    await press("2024");
    await shows("2024");
    await focusIsOn("Jan");
    await hydrated.keyboard.press("ArrowRight");
    await focusIsOn("Feb");
    await hydrated.keyboard.press("Enter");
    await shows("February 2024");
    await focusIsOn("29 January 2024");
    await caption(
      browser,
      component,
      "2024, then February by the keyboard. The focus is on the first day drawn.",
    );
    await press("29 February 2024");
    await expect
      .poll(() => group.getByRole("button", { pressed: true }).getAttribute("aria-label"))
      .toBe("29 February 2024");
    await caption(browser, component, "The app chose 29 February.");
  });

  test("the year keys go a year and ten years away, stop at the last date and y shows the months", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, calendarSectionId, component);
    const { shows, press, focusIsOn } = calendarOf(browser, "own");
    await press("12 March 2026");
    await hydrated.keyboard.press("Control+ArrowDown");
    await shows("March 2027");
    await caption(browser, component, "Ctrl and the down arrow went to March 2027.");
    await hydrated.keyboard.press("Control+Shift+ArrowUp");
    await shows("December 2019");
    await caption(browser, component, "Ten years back stops at December 2019, the first allowed.");
    await hydrated.keyboard.press("Control+Shift+ArrowDown");
    await shows("August 2028");
    await caption(browser, component, "Ten years on stops at August 2028, the last allowed.");
    await press("15 August 2028");
    await hydrated.keyboard.press("Shift+PageUp");
    await focusIsOn("15 August 2027");
    await caption(browser, component, "Shift and Page Up went to the same day, a year back.");
    await hydrated.keyboard.press("y");
    await shows("2027");
    await caption(browser, component, "The y key shows the months of 2027.");
  });

  test("an app that holds the page gets each request and can refuse it", async ({
    browser,
    hydrated: _hydrated,
  }) => {
    await focusOn(browser, calendarSectionId, component);
    const { group, shows, press, focusIsOn } = calendarOf(browser, "held");
    const asked = () => group.getByLabel(calendarNames.asked).textContent();
    await shows("March 2026", "April 2026");
    await press("Next");
    await shows("April 2026", "May 2026");
    expect(await asked()).toBe("2026-04-12");
    await caption(browser, component, "The arrow asked for 12 April, and the app gave it.");
    await group.getByRole("checkbox", { name: calendarNames.refuses, exact: true }).click();
    await press("Next");
    await expect.poll(asked).toBe("2026-05-12");
    await shows("April 2026", "May 2026");
    await press("May 2026");
    await expect.poll(asked).toBe("year");
    await shows("April 2026", "May 2026");
    await focusIsOn("May 2026");
    await caption(browser, component, "The app refused May and the months. Nothing moved.");
    await group.getByRole("checkbox", { name: calendarNames.refuses, exact: true }).click();
    await press("May 2026");
    await shows("2026", "2027");
    await focusIsOn("2027");
    await caption(
      browser,
      component,
      "It gave the months. The label of the second column has focus.",
    );
  });

  test("a month and a year are chosen from native selects, within the bounds", async ({
    browser,
    hydrated: _hydrated,
  }) => {
    await focusOn(browser, calendarSectionId, component);
    const { group } = calendarOf(browser, "selects");
    const month = group.getByRole("combobox", { name: "Month", exact: true });
    const year = group.getByRole("combobox", { name: "Year", exact: true });
    const chosen = async () => [await month.inputValue(), await year.inputValue()];
    const days = () =>
      group.getByRole("table").getByRole("button").first().getAttribute("aria-label");

    expect(await chosen()).toEqual(["2", "2026"]);
    await caption(browser, component, "Before: March 2026, in two selects.");
    await month.selectOption("November");
    await expect.poll(chosen).toEqual(["10", "2026"]);
    await expect.poll(days).toBe("26 October 2026");
    await caption(browser, component, "After: November 2026 was chosen.");
    await year.selectOption("2028");
    await expect.poll(chosen).toEqual(["7", "2028"]);
    await caption(
      browser,
      component,
      "November 2028 is past the last date, so it shows August 2028.",
    );
  });

  test("the app's class and style prop win over the look of the calendar", async ({
    browser,
    hydrated: _hydrated,
    expected,
  }) => {
    await focusOn(browser, calendarSectionId, component);
    const { group } = calendarOf(browser, "own");
    await caption(browser, component, "The app gave the calendar a red background and padding.");
    expect(
      await group.locator(":scope > div").evaluate((root) => {
        const { backgroundColor, paddingTop } = getComputedStyle(root);
        return { backgroundColor, paddingTop };
      }),
    ).toEqual({
      backgroundColor: "oklch(0.58 0.22 20)",
      paddingTop: expected("--osechi-spacing-md"),
    });
  });
});
