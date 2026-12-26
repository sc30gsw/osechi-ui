import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator } from "playwright";
import {
  timePickerNames,
  timePickerPortals,
  timePickerSectionId,
  type timePickerToggles,
} from "#/src/sections/time-picker-setups.ts";
import { stableClass } from "../../../packages/core/src/stable-class.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/TimePickerSection.tsx"));

const component = "TimePicker";
const dropdown = `.${stableClass(component, "dropdown")}`;
const field = `.${stableClass(component, "field")}`;

async function valuesIn(picker: Locator): Promise<string[]> {
  const fields = await picker.locator(field).all();
  return Promise.all(fields.map((each) => each.inputValue()));
}

describe("the time pickers of the playground", () => {
  test("a time is typed through its fields, stepped and cleared, and the app hears each one", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timePickerSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, timePickerSectionId);
    const picker = section.getByRole("group", { name: timePickerNames.live, exact: true });
    const hours = picker.getByRole("spinbutton", { name: timePickerNames.hours, exact: true });
    const minutes = picker.getByRole("spinbutton", { name: timePickerNames.minutes, exact: true });
    const held = section.getByRole("status").first();
    const isFocused = (name: string) =>
      page.evaluate((label) => document.activeElement?.getAttribute("aria-label") === label, name);

    await caption(browser, component, "Before: the app holds 12:00.");
    expect(await held.textContent()).toBe("12:00");

    await hours.click();
    await page.keyboard.type("0945");
    await expect.poll(() => held.textContent()).toBe("09:45");
    expect(await isFocused(timePickerNames.minutes)).toBe(true);
    await caption(browser, component, "After: 0945 typed in one go fills both fields.");

    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => held.textContent()).toBe("08:46");
    await caption(browser, component, "After: the arrow keys step a field and move between them.");

    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Backspace");
    await expect.poll(() => held.textContent()).toBe("nothing");
    expect(await hours.inputValue()).toBe("08");
    await page.keyboard.type("15");
    await expect.poll(() => held.textContent()).toBe("08:15");
    await caption(browser, component, "After: the hours stay while the minutes are typed again.");

    await section.getByRole("button", { name: timePickerNames.clear, exact: true }).click();
    await expect.poll(() => held.textContent()).toBe("nothing");
    expect([await hours.inputValue(), await minutes.inputValue()]).toEqual(["", ""]);
    expect(await isFocused(timePickerNames.hours)).toBe(true);
    await caption(browser, component, "After: the clear button empties the fields.");
  });

  test("the clock, the seconds, the limits and the states of a picker follow the app", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timePickerSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, timePickerSectionId);
    const picker = section.getByRole("group", { name: timePickerNames.live, exact: true });
    const hours = picker.getByRole("spinbutton", { name: timePickerNames.hours, exact: true });
    const held = section.getByRole("status").first();
    const press = (name: (typeof timePickerToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    const fields = () => valuesIn(picker);

    await caption(browser, component, "12-hour clock: before (off). 12:00 has two fields.");
    expect(await fields()).toEqual(["12", "00"]);
    await press("Use the 12-hour clock");
    await expect.poll(fields).toEqual(["12", "00", "PM"]);
    await caption(browser, component, "12-hour clock: after (on). The day period shows.");
    await picker.getByLabel(timePickerNames.amPm, { exact: true }).selectOption("AM");
    await expect.poll(() => held.textContent()).toBe("00:00");
    await press("Use the 12-hour clock");
    await expect.poll(fields).toEqual(["00", "00"]);

    await press("Ask for the seconds");
    await expect.poll(fields).toEqual(["00", "00", ""]);
    await caption(browser, component, "Seconds: after (on). A third field waits for them.");
    await press("Ask for the seconds");

    await press("Hold it to 10:00 to 18:00");
    await hours.click();
    await page.keyboard.type("0930");
    await section.getByRole("heading", { name: component, exact: true }).click();
    await hours.blur();
    await expect.poll(() => held.textContent()).toBe("10:00");
    await caption(browser, component, "Limits: after (on). 09:30 turned into 10:00.");
    await press("Hold it to 10:00 to 18:00");

    await press("Keep the time as it is");
    await hours.focus();
    await page.keyboard.press("ArrowUp");
    expect(await fields()).toEqual(["10", "00"]);
    await caption(browser, component, "Read-only: after (on). The arrow key changes nothing.");
    await press("Keep the time as it is");

    await press("Turn the picker off");
    await expect.poll(() => hours.isDisabled()).toBe(true);
    await caption(browser, component, "Disabled: after (on). The fields take no focus.");
    await press("Turn the picker off");

    await press("Show the error");
    await expect
      .poll(() => section.getByText("We are closed then", { exact: true }).count())
      .toBe(1);
    await caption(browser, component, "Error: after (on). A message shows.");
  });

  test("a dropdown opens with the focus and gives the time by presses, from its lists or its presets", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timePickerSectionId, component, [
      `#${timePickerPortals.live}`,
      `#${timePickerPortals.presets}`,
    ]);
    const page = playwrightPage(hydrated);
    const section = inSection(page, timePickerSectionId);
    const picker = section.getByRole("group", { name: timePickerNames.live, exact: true });
    const held = section.getByRole("status").first();
    const open = inSection(page, timePickerPortals.live).locator(dropdown);
    const offered = inSection(page, timePickerPortals.presets).locator(dropdown);

    await section.getByRole("button", { name: "Open a dropdown", exact: true }).click();
    await caption(browser, component, "Before: the dropdown is closed.");
    expect(await open.count()).toBe(0);

    await picker.getByRole("spinbutton", { name: timePickerNames.hours, exact: true }).click();
    await expect.poll(() => open.count()).toBe(1);
    await caption(browser, component, "After: it opens with the focus.");
    const list = (name: string) => open.getByRole("group", { name, exact: true });
    await list(timePickerNames.hours).getByRole("button", { name: "15", exact: true }).click();
    await list(timePickerNames.minutes).getByRole("button", { name: "05", exact: true }).click();
    await expect.poll(() => held.textContent()).toBe("15:05");
    await caption(browser, component, "After: two presses choose 15:05.");

    await section.getByRole("heading").click();
    await expect.poll(() => open.count()).toBe(0);
    const lunch = section.getByRole("group", { name: timePickerNames.presets, exact: true });
    await lunch.getByRole("spinbutton", { name: timePickerNames.hours, exact: true }).click();
    await offered.getByRole("button", { name: "12:30", exact: true }).click();
    await expect.poll(() => offered.count()).toBe(0);
    expect(await valuesIn(lunch)).toEqual(["12", "30"]);
    await caption(browser, component, "After: a preset fills the fields and closes the dropdown.");
  });

  test("a form sends the time, a duration passes 24 hours, and the app's theme sets the clock", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timePickerSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, timePickerSectionId);
    const hoursOf = (name: string) =>
      section
        .getByRole("group", { name, exact: true })
        .getByRole("spinbutton", { name: timePickerNames.hours, exact: true });

    const sent = await section
      .locator("form")
      .evaluate((form) => new FormData(form as HTMLFormElement).get("alarm"));
    expect(sent).toBe("07:30");
    await caption(browser, component, "The form sends alarm=07:30.");

    const length = hoursOf(timePickerNames.duration);
    await length.focus();
    await page.keyboard.press("ArrowUp");
    await expect.poll(() => length.inputValue()).toBe("37");
    await caption(browser, component, "A duration goes past 24 hours: 37:15.");

    expect(await hoursOf(timePickerNames.themed).inputValue()).toBe("06");
    await caption(browser, component, "The theme gives the last picker the 12-hour clock.");
  });
});
