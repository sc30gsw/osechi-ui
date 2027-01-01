import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  calendarNames,
  calendarSectionId,
  outsideButtons,
  periodControls,
} from "#/src/sections/calendar-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { openedOn, test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { still } from "#/tests/support/still.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const sectionTest = base.extend(showsOnly("../src/sections/CalendarSection.tsx"));
const test = sectionTest.extend(openedOn("2023-05-15"));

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
    await caption(
      browser,
      component,
      "押す前：今日は 2023 年 5 月 15 日。カレンダーは 2026 年 3 月の日を示している。",
      still("up-to-the-years", group),
    );
    await press("March 2026");
    await shows("2026");
    await focusIsOn("2026");
    await caption(
      browser,
      component,
      "「March 2026」を押した後：2026 年の月が並び、焦点は「2026」の見出しにある。",
      still("up-to-the-years", group),
    );
    await press("2026");
    await shows("2020 – 2029");
    await focusIsOn("2023");
    await caption(
      browser,
      component,
      "「2026」を押した後：年が並び、焦点は今年の 2023 にある。",
      still("up-to-the-years", group, group.getByRole("button", { name: "2023", exact: true })),
    );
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
      "2024 を押し、矢印キーと Enter で 2 月へ進んだ後：焦点は最初の日にある。",
      still("down-to-a-day", group),
    );
    await press("29 February 2024");
    await expect
      .poll(() => group.getByRole("button", { pressed: true }).getAttribute("aria-label"))
      .toBe("29 February 2024");
    await caption(
      browser,
      component,
      "2 月 29 日を押した後：その日が選ばれた。",
      still("down-to-a-day", group, group.getByRole("button", { pressed: true })),
    );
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
    const { group } = calendarOf(browser, "nativeSelects");
    const month = group.getByRole("combobox", { name: "Month", exact: true });
    const year = group.getByRole("combobox", { name: "Year", exact: true });
    const chosen = async () => [await month.inputValue(), await year.inputValue()];
    const days = () =>
      group.getByRole("grid").getByRole("button").first().getAttribute("aria-label");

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

  test("an app picks a whole week, shown under the pointer first", async ({
    browser,
    hydrated: _hydrated,
  }) => {
    await focusOn(browser, calendarSectionId, component);
    const { group, shows, press } = calendarOf(browser, "week");
    const told = () => group.getByLabel(calendarNames.weekTold).textContent();
    const inRange = () =>
      group
        .locator("[data-in-range]")
        .evaluateAll((days) => days.map((day) => day.getAttribute("aria-label")));
    const week = [16, 17, 18, 19, 20, 21, 22].map((day) => `${day} March 2026`);

    await shows("Mar 2026");
    await group.getByRole("button", { name: "18 March 2026", exact: true }).hover();
    await expect.poll(inRange).toEqual(week);
    await caption(browser, component, "The pointer is on 18 March: its week is shown.");
    await press("18 March 2026");
    await group.getByLabel(calendarNames.weekTold).hover();
    await expect.poll(inRange).toEqual(week);
    expect(await group.getByRole("button", { pressed: true }).count()).toBe(7);
    expect(await told()).toBe("the week of 2026-03-16");
    await caption(browser, component, "The week of 16 March is picked, and stays.");
    await press("Next");
    await expect.poll(told).toBe("on to 2026-04-12");
    await press("Previous");
    await expect.poll(told).toBe("back to 2026-03-12");
  });

  test("buttons outside turn a calendar and change its level, and the app reads what it shows", async ({
    browser,
    hydrated: _hydrated,
  }) => {
    await focusOn(browser, calendarSectionId, component);
    const { group, shows, press } = calendarOf(browser, "outside");
    const told = group.getByLabel(calendarNames.outsideShown);
    await shows("March 2026");
    await caption(browser, component, "Before: March 2026, with four buttons of the app above.");
    await press(outsideButtons.next);
    await shows("April 2026");
    await press(outsideButtons.nextYear);
    await shows("April 2027");
    await caption(browser, component, "The app's buttons went a month on, then a year on.");
    await press("April 2027");
    await press(outsideButtons.previous);
    await shows("2026");
    await expect.poll(() => told.textContent()).toBe("year 2026-04-12");
    await caption(browser, component, "At the months, the same button goes a year back.");
    await press(outsideButtons.years);
    await shows("2020 – 2029");
    await expect.poll(() => told.textContent()).toBe("decade 2026-04-12");
    await caption(browser, component, "Another button of the app shows the years.");
  });

  test("a calendar of years and months never shows days, and tells the app each step", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, calendarSectionId, component);
    const { group, shows, press } = calendarOf(browser, "periods");
    const tells = (text: string) =>
      expect.poll(() => group.getByLabel(calendarNames.periodsTold).textContent()).toBe(text);

    await shows("Year 2026");
    await press(periodControls.nextYear);
    await tells("a year on to 2027-03-12");
    await press(periodControls.previousYear);
    await tells("a year back to 2026-03-12");
    await group.getByRole("button", { name: "May", exact: true }).hover();
    await tells("over the month of 2026-05-01");
    await press("May");
    await tells("the month of 2026-05-01");
    await shows("Year 2026");
    await caption(browser, component, "May was picked. The months stay, for days are left out.");
    await press("Year 2026");
    await shows("2020 to 2029");
    await press(periodControls.nextDecade);
    await tells("ten years on to 2036-03-12");
    await press(periodControls.previousDecade);
    await tells("ten years back to 2026-03-12");
    await group.getByRole("button", { name: "’24", exact: true }).hover();
    await tells("over the year of 2024-01-01");
    await group.getByText("2020 to 2029", { exact: true }).hover();
    await group.getByRole("button", { name: "’24", exact: true }).focus();
    await hydrated.keyboard.press("Enter");
    await tells("the year of 2024-01-01");
    await shows("Year 2024");
    await caption(browser, component, "2024 was picked, and its months are shown.");
  });

  test("the app's class and style prop win over the look of the calendar", async ({
    browser,
    hydrated: _hydrated,
    expected,
  }) => {
    await focusOn(browser, calendarSectionId, component);
    const { group } = calendarOf(browser, "today");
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
