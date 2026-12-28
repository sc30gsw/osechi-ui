import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  dateInputActions,
  dateInputNames,
  dateInputPortalId,
  dateInputSectionId,
  dateInputSettings,
  toldName,
} from "#/src/sections/date-input-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/DateInputSection.tsx"));
const component = "DateInput";

function inputsOf(browser: Browser) {
  const page = playwrightPage(browser);
  const section = inSection(page, dateInputSectionId);
  const calendar = inSection(page, dateInputPortalId).getByRole("grid");
  const input = (of: keyof typeof dateInputNames) =>
    section.getByLabel(dateInputNames[of], { exact: true });
  const button = (name: string) => section.getByRole("button", { name, exact: true });
  return {
    calendar,
    input,
    button,
    setting: (of: keyof typeof dateInputSettings) =>
      section.getByLabel(dateInputSettings[of], { exact: true }),
    pick: (name: string) =>
      inSection(page, dateInputPortalId).getByRole("button", { name, exact: true }).click(),
    closed: () => expect.poll(() => calendar.count()).toBe(0),
    shows: (of: keyof typeof dateInputNames, text: string) =>
      expect.poll(() => input(of).inputValue()).toBe(text),
    tells: (value: string | null) =>
      expect
        .poll(() => section.getByLabel(toldName, { exact: true }).textContent())
        .toBe(JSON.stringify(value)),
    sent: async () => {
      await button(dateInputActions.send).click();
      return section.locator("[data-sent]").textContent();
    },
  };
}

describe("the date input section in a freshly hydrated page", () => {
  test("a typed date turns the calendar to its month, a text without one is replaced when it is left, and the form sends the date", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dateInputSectionId, component);
    const inputs = inputsOf(browser);
    await inputs.input("arrival").click();
    await inputs.calendar.waitFor();
    await caption(browser, component, "Focus opens the calendar under the input.");
    await hydrated.keyboard.type("April 2, 2026");
    await inputs.tells("2026-04-02");
    await expect
      .poll(() =>
        inputs.calendar.getByRole("button", { name: "2 April 2026", exact: true }).count(),
      )
      .toBe(1);
    await caption(browser, component, "A typed date: the calendar turned to its month.");
    await inputs.input("arrival").fill("soon");
    await caption(browser, component, "A text without a date asks for nothing.");
    await hydrated.keyboard.press("Tab");
    await inputs.shows("arrival", "April 2, 2026");
    await inputs.closed();
    await caption(
      browser,
      component,
      "Before: with fixOnBlur a text without a date is replaced by the date.",
    );
    expect(await inputs.sent()).toBe("2026-04-02");
    await inputs.setting("fixes").uncheck();
    await inputs.input("arrival").fill("soon");
    await hydrated.keyboard.press("Tab");
    await inputs.shows("arrival", "soon");
    await caption(browser, component, "After: with fixOnBlur off the text stays.");
  });

  test("a picked day is written and leaves the focus in the input, Escape closes the calendar, and the clear button empties it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dateInputSectionId, component);
    const inputs = inputsOf(browser);
    const holdsFocus = () =>
      inputs.input("arrival").evaluate((element) => element === document.activeElement);
    await inputs.button(dateInputActions.open).click();
    await inputs.pick("20 March 2026");
    await inputs.closed();
    await inputs.shows("arrival", "March 20, 2026");
    await caption(browser, component, "A picked day is written, and the calendar closed.");
    await inputs.input("arrival").click();
    await inputs.pick("21 March 2026");
    await inputs.closed();
    expect(await holdsFocus()).toBe(true);
    await inputs.input("arrival").click();
    await inputs.calendar.waitFor();
    await hydrated.keyboard.press("Escape");
    await inputs.closed();
    await inputs.button(dateInputActions.clear).click();
    await inputs.shows("arrival", "");
    await inputs.tells(null);
    await caption(browser, component, "The clear button emptied the input.");
    await inputs.setting("readOnly").check();
    await inputs.input("arrival").click();
    await inputs.closed();
  });

  test("the app writes and reads the text itself, a preset is one press, and a time is kept", async ({
    browser,
    hydrated: _hydrated,
  }) => {
    await focusOn(browser, dateInputSectionId, component);
    const inputs = inputsOf(browser);
    await inputs.shows("release", "2026/04/01");
    await inputs.input("release").fill("june");
    await inputs.tells("2026-06-30");
    await inputs.pick("Start of spring");
    await inputs.shows("release", "2026/03/20");
    await caption(browser, component, "A preset is taken with one press.");
    await inputs.input("release").click();
    await inputs.pick("20 March 2026");
    await inputs.shows("release", "");
    await caption(browser, component, "allowDeselect: the picked day is taken back.");
    await inputs.shows("meeting", "2026-03-14 09:30");
    await inputs.input("meeting").fill("2026-03-15 18:00");
    await inputs.tells("2026-03-15 18:00:00");
    await caption(browser, component, "withTime: the time of the text is kept.");
  });
});
