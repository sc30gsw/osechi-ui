import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  datePickersSectionId,
  deselectSetting,
  lastQuarterName,
  pickedNames,
  pickerNames,
  singleSetting,
} from "#/src/sections/date-pickers-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/DatePickersSection.tsx"));

const component = "DatePicker";

function pickerOf(browser: Browser, name: keyof typeof pickerNames) {
  const group = inSection(playwrightPage(browser), datePickersSectionId).getByRole("group", {
    name: pickerNames[name],
  });
  const button = (text: string) => group.getByRole("button", { name: text, exact: true });
  const namesOf = (selector: string) =>
    group
      .locator(selector)
      .evaluateAll((all) =>
        all.map((control) => control.getAttribute("aria-label") ?? control.textContent),
      );
  return {
    group,
    button,
    press: (text: string) => button(text).click(),
    selected: (...names: readonly string[]) =>
      expect.poll(() => namesOf('[aria-pressed="true"]:not([data-hidden])')).toEqual([...names]),
    inRange: (...names: readonly string[]) =>
      expect.poll(() => namesOf("[data-in-range]:not([data-selected])")).toEqual([...names]),
    tells: (value: unknown) =>
      expect
        .poll(() => group.getByLabel(pickedNames[name]).textContent())
        .toBe(value === "" ? "" : JSON.stringify(value)),
  };
}

describe("the date pickers section in a freshly hydrated page", () => {
  test("a press picks a day in place of the one before, and the months mark its month", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, datePickersSectionId, component);
    const { press, selected, tells, button } = pickerOf(browser, "day");
    await selected("10 March 2026");
    await caption(browser, component, "Before: 10 March is picked from the start.");
    await press("12 March 2026");
    await selected("12 March 2026");
    await tells("2026-03-12");
    await caption(browser, component, "After: 12 March is picked, and the app was told.");
    await hydrated.keyboard.press("ArrowDown");
    await hydrated.keyboard.press("Enter");
    await tells("2026-03-19");
    await button("March 2026").click();
    await selected("Mar");
    await caption(browser, component, "One level up, the month of the picked day is marked.");
  });

  test("a press adds a day to several, and a second press takes it out", async ({
    browser,
    hydrated: _hydrated,
  }) => {
    await focusOn(browser, datePickersSectionId, component);
    const { press, selected, tells } = pickerOf(browser, "days");
    await press("12 March 2026");
    await press("10 March 2026");
    await selected("10 March 2026", "12 March 2026");
    await tells(["2026-03-12", "2026-03-10"]);
    await caption(browser, component, "Two days are picked.");
    await press("12 March 2026");
    await selected("10 March 2026");
    await tells(["2026-03-10"]);
    await caption(browser, component, "A second press took 12 March out.");
  });

  test("a range shows where it would end while the pointer moves, but not on a day that is off", async ({
    browser,
    hydrated: _hydrated,
  }) => {
    await focusOn(browser, datePickersSectionId, component);
    const { button, group, press, selected, inRange, tells } = pickerOf(browser, "stay");
    await press("15 March 2026");
    await tells(["2026-03-15", null]);
    await button("19 March 2026").hover();
    await inRange("16 March 2026", "17 March 2026", "18 March 2026", "19 March 2026");
    await caption(browser, component, "The pointer is on 19 March: the range up to it is shown.");
    await group.getByRole("button", { name: "20 March 2026", exact: true }).hover({ force: true });
    await inRange("16 March 2026", "17 March 2026", "18 March 2026", "19 March 2026");
    await press("22 March 2026");
    await selected("15 March 2026", "22 March 2026");
    await tells(["2026-03-15", "2026-03-22"]);
    await caption(browser, component, "The second press ended the range on 22 March.");
  });

  test("in the dark scheme the days between the ends of a range keep their fill under the pointer and after a press", async ({
    browser,
    hydrated,
  }) => {
    await hydrated.evaluate(() => {
      document.documentElement.setAttribute("data-osechi-color-scheme", "dark");
      return null;
    });
    await focusOn(browser, datePickersSectionId, component);
    const { group, button, press, inRange, selected } = pickerOf(browser, "stay");
    const fillOf = (day: string) =>
      button(day).evaluate((element) => getComputedStyle(element).backgroundColor);
    const between = /^oklch\(0\.32 0\.08 253\.83\d*\)$/;
    const march = group.getByRole("grid").first();
    await march.evaluate((element) => element.scrollIntoView({ block: "center" }));
    const preview = { image: "dark-range-preview", parts: [march] };
    const picked = { image: "dark-range-picked", parts: [march] };
    await caption(browser, component, "操作の前：暗い配色で、まだ何も選んでいません。", preview);
    await press("15 March 2026");
    await button("18 March 2026").hover();
    await inRange("16 March 2026", "17 March 2026", "18 March 2026");
    await expect.poll(() => fillOf("17 March 2026")).toMatch(between);
    await expect.poll(() => fillOf("18 March 2026")).toMatch(between);
    await caption(
      browser,
      component,
      "15 日を押し、18 日にポインターを乗せました。そこまでの日が青い帯に見えます。",
      preview,
    );
    await caption(browser, component, "次の操作の前：15 日から 18 日までの帯です。", picked);
    await press("22 March 2026");
    await selected("15 March 2026", "22 March 2026");
    await button("17 March 2026").hover();
    await expect.poll(() => fillOf("17 March 2026")).toMatch(between);
    await expect.poll(() => fillOf("21 March 2026")).toMatch(between);
    await caption(
      browser,
      component,
      "22 日を押して期間を決め、17 日にポインターを乗せました。帯の色は変わりません。",
      picked,
    );
  });

  test("a second press on the start of a range takes it back, and is a range of one day once the app allows it", async ({
    browser,
    hydrated: _hydrated,
  }) => {
    await focusOn(browser, datePickersSectionId, component);
    const { group, press, selected, tells } = pickerOf(browser, "stay");
    await press("15 March 2026");
    await press("15 March 2026");
    await tells([null, null]);
    await selected();
    await caption(browser, component, "Off: the second press took the start back.");
    await group.getByLabel(singleSetting).check();
    await press("15 March 2026");
    await press("15 March 2026");
    await tells(["2026-03-15", "2026-03-15"]);
    await selected("15 March 2026");
    await caption(browser, component, "On: one day alone is a range.");
  });

  test("a ready range is picked with one press and shown, and the arrows move among the ready ranges", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, datePickersSectionId, component);
    const { button, press, selected, tells } = pickerOf(browser, "stay");
    await press("Golden week");
    await tells(["2026-04-29", "2026-05-05"]);
    await selected("29 April 2026", "5 May 2026");
    await expect.poll(() => button("April 2026").count()).toBe(1);
    await caption(browser, component, "One press picked the week and turned to it.");
    await button("Golden week").focus();
    await hydrated.keyboard.press("ArrowDown");
    await expect
      .poll(() => button("Any time").evaluate((preset) => preset.matches(":focus")))
      .toBe(true);
    await tells(["2026-04-29", "2026-05-05"]);
    await hydrated.keyboard.press("Enter");
    await tells([null, null]);
    await selected();
    await caption(browser, component, "ArrowDown and Enter picked no dates at all.");
  });

  test("a picker whose day the app holds takes the day back only when it may", async ({
    browser,
    hydrated: _hydrated,
  }) => {
    await focusOn(browser, datePickersSectionId, component);
    const { group, press, selected, tells } = pickerOf(browser, "held");
    await press("12 March 2026");
    await tells("2026-03-12");
    await selected("12 March 2026");
    await caption(browser, component, "Off: a press on the picked day picks it again.");
    await group.getByLabel(deselectSetting).check();
    await press("12 March 2026");
    await tells(null);
    await selected();
    await caption(browser, component, "On: a press on the picked day takes it back.");
  });

  test("quarters are added one by one, and one that is off is not", async ({
    browser,
    hydrated: _hydrated,
  }) => {
    await focusOn(browser, datePickersSectionId, component);
    const { button, group, press, selected, tells } = pickerOf(browser, "quarters");
    const last = () => group.getByLabel(lastQuarterName).textContent();
    await button("Qtr 3").hover();
    await expect.poll(last).toBe("pointed at 2026-07-01");
    await press("Qtr 3");
    await expect.poll(last).toBe("pressed 2026-07-01");
    await press("Qtr 1");
    await selected("Qtr 1", "Qtr 3");
    await tells(["2026-07-01", "2026-01-01"]);
    expect(await button("Qtr 4").isDisabled()).toBe(true);
    await caption(browser, "QuarterPicker", "The third and the first quarter are picked.");
    await press("Next");
    await expect.poll(last).toBe("a year on to 2027-03-14");
    await press("Previous");
    await expect.poll(last).toBe("a year back to 2026-03-14");
  });

  test("a picker that starts at the years goes on to the quarters of the year that is pressed", async ({
    browser,
    hydrated: _hydrated,
  }) => {
    await focusOn(browser, datePickersSectionId, component);
    const { button, press, selected, tells } = pickerOf(browser, "laterQuarter");
    await press("2027");
    await press("Q2");
    await selected("Q2");
    await tells("2027-04-01");
    expect(await button("2027").isDisabled()).toBe(false);
    await caption(browser, "QuarterPicker", "The second quarter of 2027 is picked.");
  });

  test("a press on a day or on the number of a week picks the week, and the arrows move among the weeks", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, datePickersSectionId, component);
    const { group, press, tells } = pickerOf(browser, "weeks");
    const week = (number: number) =>
      group.getByRole("button", { name: new RegExp(`^${number}, `) });
    const picked = () =>
      group
        .locator("[data-week-control][data-selected]")
        .evaluateAll((all) => all.map((control) => control.textContent));
    await press("5 March 2026");
    await tells(["2026-03-02", null]);
    await expect.poll(picked).toEqual(["10"]);
    await week(13).hover();
    await expect.poll(() => group.locator("[data-in-range]").count()).toBe(28);
    await caption(browser, "WeekPicker", "Week 10 is picked, and the pointer is on week 13.");
    await week(13).click();
    await tells(["2026-03-02", "2026-03-23"]);
    await expect.poll(picked).toEqual(["10", "13"]);
    expect(await week(14).isDisabled()).toBe(true);
    await hydrated.keyboard.press("ArrowDown");
    await expect.poll(() => week(15).evaluate((button) => button.matches(":focus"))).toBe(true);
    await hydrated.keyboard.press("Enter");
    await tells(["2026-04-06", null]);
    await caption(
      browser,
      "WeekPicker",
      "The arrow went past week 14, which is off, and Enter started a new range.",
    );
  });

  test("months are picked from and to, and a year goes on to no months", async ({
    browser,
    hydrated: _hydrated,
  }) => {
    await focusOn(browser, datePickersSectionId, component);
    const months = pickerOf(browser, "month");
    await months.press("May");
    await months.button("Mar").hover();
    await months.inRange("Mar", "Apr");
    await months.press("Mar");
    await months.selected("Mar", "May");
    await months.tells(["2026-03-01", "2026-05-01"]);
    await caption(browser, "MonthPicker", "May, then March: the range is in order.");
    const years = pickerOf(browser, "year");
    await years.press("2024");
    await years.selected("2024");
    await years.tells("2024-01-01");
    await expect.poll(() => years.button("2025").count()).toBe(1);
    await caption(browser, "YearPicker", "2024 is picked, and the years stay.");
  });

  test("an app that holds the level shows the years again once a month is picked", async ({
    browser,
    hydrated: _hydrated,
  }) => {
    await focusOn(browser, datePickersSectionId, "MonthPicker");
    const { press, selected, tells } = pickerOf(browser, "monthOfAnyYear");
    await press("2024");
    await caption(browser, "MonthPicker", "2024 was pressed: its months show.");
    await press("May");
    await tells("2024-05-01");
    await selected("2024");
    await caption(browser, "MonthPicker", "May was picked: the app shows the years again.");
  });

  test("the app's class and a style prop win over the look of a picker", async ({
    browser,
    hydrated: _hydrated,
    expected,
  }) => {
    await focusOn(browser, datePickersSectionId, component);
    const { group } = pickerOf(browser, "own");
    await caption(browser, component, "The app gave the picker a red background and padding.");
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
