import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  lastClosedName,
  pickerInputActions,
  pickerInputNames,
  pickerInputSettings,
  pickerInputsPortalId,
  pickerInputsSectionId,
  toldName,
} from "#/src/sections/picker-inputs-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/PickerInputsSection.tsx"));

function pickersOf(browser: Browser) {
  const page = playwrightPage(browser);
  const section = inSection(page, pickerInputsSectionId);
  const dropdown = inSection(page, pickerInputsPortalId).locator('[role="dialog"]:not([hidden])');
  const input = (of: keyof typeof pickerInputNames) =>
    section.getByLabel(pickerInputNames[of], { exact: true });
  const button = (name: string) => section.getByRole("button", { name, exact: true });
  return {
    page,
    dropdown,
    input,
    open: async (of: keyof typeof pickerInputNames) => {
      await input(of).click();
      await dropdown.waitFor();
    },
    pick: (name: string) => dropdown.getByRole("button", { name, exact: true }).click(),
    closed: () => expect.poll(() => dropdown.count()).toBe(0),
    shows: (of: keyof typeof pickerInputNames, text: string) =>
      expect.poll(() => input(of).textContent()).toBe(text),
    button,
    setting: (of: keyof typeof pickerInputSettings) =>
      section.getByLabel(pickerInputSettings[of], { exact: true }),
    tells: (value: unknown) =>
      expect
        .poll(() => section.getByLabel(toldName).textContent())
        .toBe(value === "" ? "" : JSON.stringify(value)),
    lastClosed: () => section.getByLabel(lastClosedName).textContent(),
    sent: async () => {
      await button(pickerInputActions.send).click();
      return section.locator("dd").allTextContents();
    },
  };
}

describe("the picker inputs section in a freshly hydrated page", () => {
  test("a press opens the days, a picked day closes them and is written in the input, and the clear button empties it", async ({
    browser,
    hydrated,
  }) => {
    const component = "DatePickerInput";
    await focusOn(browser, pickerInputsSectionId, component);
    const picker = pickersOf(browser);
    await picker.shows("visit", "Pick a day");
    await caption(browser, component, "Before: nothing is picked.");
    await picker.open("visit");
    await caption(browser, component, "Open: the calendar is under the input.");
    await picker.pick("20 March 2026");
    await picker.closed();
    await picker.shows("visit", "March 20, 2026");
    await picker.tells("2026-03-20");
    expect(await picker.lastClosed()).toBe(pickerInputNames.visit);
    await caption(browser, component, "After: the day is written, and the calendar closed.");
    await hydrated.keyboard.press("Tab");
    await picker.setting("clearSectionMode").selectOption("rightSection");
    await expect.poll(() => picker.button(pickerInputActions.clear).count()).toBe(0);
    await caption(browser, component, "clearSectionMode rightSection: no clear button.");
    await picker.setting("clearSectionMode").selectOption("clear");
    await picker.shows("visit", "March 20, 2026");
    await caption(browser, component, "clearSectionMode clear: the clear button alone.");
    await picker.button(pickerInputActions.clear).click();
    await picker.shows("visit", "Pick a day");
    await picker.closed();
    await caption(browser, component, "The clear button emptied the input.");
  });

  test("the keyboard opens the days, picks one and comes back to the input, and Escape picks nothing", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, pickerInputsSectionId, "DatePickerInput");
    const picker = pickersOf(browser);
    const holdsFocus = () =>
      picker.input("visit").evaluate((element) => element === document.activeElement);
    const calendarHoldsFocus = () =>
      picker.dropdown.evaluate((element) => element.contains(document.activeElement));
    await picker.open("visit");
    await picker.pick("14 March 2026");
    await picker.closed();
    await picker.input("visit").focus();
    await hydrated.keyboard.press("Enter");
    await picker.dropdown.waitFor();
    await expect.poll(calendarHoldsFocus).toBe(true);
    await hydrated.keyboard.press("ArrowRight");
    await hydrated.keyboard.press("Enter");
    await picker.closed();
    await picker.tells("2026-03-15");
    await expect.poll(holdsFocus).toBe(true);
    await hydrated.keyboard.press("Enter");
    await picker.dropdown.waitFor();
    await expect.poll(calendarHoldsFocus).toBe(true);
    await hydrated.keyboard.press("Escape");
    await picker.closed();
    await picker.tells("2026-03-15");
    await expect.poll(holdsFocus).toBe(true);
  });

  test("a read-only input opens nothing, neither by a press nor from the app", async ({
    browser,
    hydrated: _hydrated,
  }) => {
    await focusOn(browser, pickerInputsSectionId, "DatePickerInput");
    const picker = pickersOf(browser);
    await picker.setting("readOnly").check();
    await picker.input("visit").click();
    await picker.button(pickerInputActions.openVisit).click();
    await picker.closed();
    await picker.setting("readOnly").uncheck();
    await picker.button(pickerInputActions.openVisit).click();
    await picker.dropdown.waitFor();
  });

  test("a range closes once it has both ends, a range without an end is emptied, and a ready range is taken", async ({
    browser,
    hydrated,
  }) => {
    const component = 'DatePickerInput type="range"';
    await focusOn(browser, pickerInputsSectionId, component);
    const picker = pickersOf(browser);
    await picker.open("stay");
    await picker.pick("10 March 2026");
    await picker.shows("stay", "2026/03/10 to ");
    await caption(browser, component, "The first press is the start. The calendar stays open.");
    await hydrated.keyboard.press("Escape");
    await picker.closed();
    await picker.shows("stay", "Pick the days");
    await caption(browser, component, "Closed without an end: the input is empty again.");
    await picker.open("stay");
    await picker.pick("10 March 2026");
    await picker.pick("12 March 2026");
    await picker.closed();
    await picker.shows("stay", "2026/03/10 to 2026/03/12");
    await caption(browser, component, "Both ends are picked, and the calendar closed.");
    await picker.setting("closes").uncheck();
    await picker.open("stay");
    await picker.pick("Golden week");
    await picker.shows("stay", "2026/04/29 to 2026/05/05");
    expect(await picker.dropdown.count()).toBe(1);
    await caption(browser, component, "closeOnChange off: a ready range leaves it open.");
  });

  test("in a low window the calendar scrolls inside its dropdown, which stays on the page", async ({
    browser,
    hydrated: _hydrated,
  }) => {
    const component = "DatePickerInput";
    await browser.setViewport({ width: 1280, height: 320 });
    await focusOn(browser, pickerInputsSectionId, component);
    const picker = pickersOf(browser);
    await picker.open("visit");
    await expect
      .poll(() =>
        picker.dropdown.evaluate((element) => {
          const { top, bottom } = element.getBoundingClientRect();
          const content = element.querySelector(".osechi-PickerInputBase-dropdownContent");
          return {
            isOnThePage: top >= 0 && bottom <= innerHeight,
            scrolls: content !== null && content.scrollHeight > content.clientHeight,
          };
        }),
      )
      .toEqual({ isOnThePage: true, scrolls: true });
    await caption(browser, component, "A low window: the calendar scrolls inside its dropdown.");
  });

  test("a modal takes the days with its button, in order, and drops them when it closes", async ({
    browser,
    hydrated,
  }) => {
    const component = 'DatePickerInput dropdownType="modal"';
    await focusOn(browser, pickerInputsSectionId, component);
    const picker = pickersOf(browser);
    await picker.open("days");
    await picker.pick("12 March 2026");
    await caption(
      browser,
      component,
      "A day is marked in the modal. The input does not have it yet.",
    );
    await picker.tells("");
    await hydrated.keyboard.press("Escape");
    await picker.closed();
    await picker.shows("days", "Pick the days");
    await picker.open("days");
    await picker.pick("12 March 2026");
    await picker.pick("10 March 2026");
    await picker.pick("Take these days");
    await picker.closed();
    await picker.shows("days", "Mar 10, Mar 12");
    await caption(browser, component, "The button took both days, in order.");
    await picker.setting("waits").uncheck();
    await picker.setting("sorts").uncheck();
    await picker.open("days");
    await picker.pick("2 March 2026");
    await picker.tells(["2026-03-10", "2026-03-12", "2026-03-02"]);
    await caption(browser, component, "applyOnSubmit off: each press is taken at once.");
  });

  test("weeks, months, quarters and years are picked from their inputs and opened by the app", async ({
    browser,
    hydrated: _hydrated,
  }) => {
    const component = "WeekPickerInput, MonthPickerInput, QuarterPickerInput, YearPickerInput";
    await focusOn(browser, pickerInputsSectionId, component);
    const picker = pickersOf(browser);
    await picker.button(pickerInputActions.openWeek).click();
    await picker.pick("18 March 2026");
    await picker.closed();
    await picker.shows("week", "Mar 16, 2026 – Mar 22, 2026");
    await caption(browser, component, "A press on a day took its week.");
    await picker.setting("longWeek").check();
    await picker.shows("week", "The week from 2026-03-16");
    await picker.open("month");
    await picker.pick("Apr");
    await picker.closed();
    await picker.shows("month", "April 2026");
    await picker.button(pickerInputActions.openQuarter).click();
    await picker.pick("Q3");
    await picker.closed();
    await picker.shows("quarter", "Q3 2026");
    await picker.button(pickerInputActions.nextYears).click();
    await picker.pick("2033");
    await picker.closed();
    await picker.shows("year", "2033");
    await caption(browser, component, "Each input writes its own period.");
  });

  test("an input with content of the app keeps its value, and the form sends every named input", async ({
    browser,
    hydrated: _hydrated,
  }) => {
    const component = "PickerInputBase";
    await focusOn(browser, pickerInputsSectionId, component);
    const picker = pickersOf(browser);
    await picker.open("delivery");
    expect(
      await picker.dropdown.getByRole("button", { name: "Save", exact: true }).isDisabled(),
    ).toBe(true);
    await picker.pick("Saturday evening");
    await picker.pick("Save");
    await picker.closed();
    await picker.shows("delivery", "Saturday evening");
    await caption(
      browser,
      component,
      "The app draws the content, and the button takes the choice.",
    );
    await picker.open("visit");
    await picker.pick("20 March 2026");
    await picker.closed();
    expect(await picker.sent()).toEqual(["2026-03-20", "", "", "2026-03-14 18:00:00"]);
    await caption(browser, component, "The form sent the picked dates.");
  });
});
