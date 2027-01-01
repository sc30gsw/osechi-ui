import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator, Page } from "playwright";
import {
  timePickerActions,
  timePickerBooking,
  timePickerChoices,
  timePickerChoicesPortal,
  timePickerChoicesSectionId,
  timePickerHints,
  timePickerListHeight,
  timePickerNames,
  timePickerOpenButton,
  timePickerPeriods,
  timePickerReach,
} from "#/src/sections/time-picker-setups.ts";
import { stableClass } from "../../../packages/core/src/stable-class.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/TimePickerChoicesSection.tsx"));

const component = "TimePicker";
const topic = "TimePicker choices";
const field = `.${stableClass(component, "field")}`;

const pickerIn = (section: Locator) => (choice: keyof typeof timePickerChoices) =>
  section.getByRole("group", { name: timePickerChoices[choice], exact: true });

const hoursOf = (picker: Locator) =>
  picker.getByRole("spinbutton", { name: timePickerNames.hours, exact: true });

const openDropdown = (page: Page) =>
  inSection(page, timePickerChoicesPortal).locator(
    `.${stableClass(component, "dropdown")}:popover-open`,
  );

const eachField = async <Read>(picker: Locator, read: (field: Locator) => Promise<Read>) =>
  Promise.all((await picker.locator(field).all()).map(read));

const fieldsOf = (picker: Locator) => eachField(picker, (each) => each.inputValue());

const withItsRightSection = (picker: Locator) => picker.locator("xpath=..");

const boxOf = (part: Locator) =>
  part.evaluate((element) => {
    const { top, bottom, width } = element.getBoundingClientRect();
    return { top, bottom, width: Math.round(width) };
  });

describe("the choices of the time pickers", () => {
  test("the app opens a dropdown with its own button, puts it above, and makes it as wide as the fields", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timePickerChoicesSectionId, topic);
    const page = playwrightPage(hydrated);
    const section = inSection(page, timePickerChoicesSectionId);
    const picker = pickerIn(section);
    const dropdown = openDropdown(page);

    await hoursOf(picker("held")).click();
    expect(await dropdown.count()).toBe(0);
    await caption(browser, topic, "Before: a press on the fields opens nothing.");
    await section.getByRole("button", { name: timePickerOpenButton, exact: true }).click();
    await expect.poll(() => dropdown.count()).toBe(1);
    await dropdown.getByRole("button", { name: "09", exact: true }).first().click();
    await expect.poll(() => fieldsOf(picker("held"))).toEqual(["09", ""]);
    await caption(browser, topic, "After: the button opens the lists.");

    await hoursOf(picker("above")).click();
    await expect
      .poll(async () => {
        const [list, fields] = [await boxOf(dropdown), await boxOf(picker("above"))];
        const gap = fields.top - list.bottom;
        return list.width > 0 && gap >= 0 && gap < 40;
      })
      .toBe(true);
    await caption(browser, topic, "After: this dropdown opens above its fields.");

    await hoursOf(picker("wide")).click();
    await expect
      .poll(async () => (await boxOf(dropdown)).width - (await boxOf(picker("wide"))).width)
      .toBe(0);
    await caption(browser, topic, "After: this dropdown is as wide as its fields.");
  });

  test("presets come from a range or in groups", async ({ browser, hydrated }) => {
    await focusOn(browser, timePickerChoicesSectionId, topic);
    const page = playwrightPage(hydrated);
    const picker = pickerIn(inSection(page, timePickerChoicesSectionId));
    const dropdown = openDropdown(page);

    await hoursOf(picker("range")).click();
    await expect.poll(() => dropdown.getByRole("button").count()).toBe(9);
    await dropdown.getByRole("button", { name: "07:30", exact: true }).click();
    await expect.poll(() => fieldsOf(picker("range"))).toEqual(["07", "30"]);
    await caption(browser, topic, "After: 07:30 comes from a range of times.");

    await hoursOf(picker("groups")).click();
    await expect.poll(() => dropdown.getByText("Evening", { exact: true }).count()).toBe(1);
    await dropdown.getByRole("button", { name: "19:00", exact: true }).click();
    await expect.poll(() => fieldsOf(picker("groups"))).toEqual(["19", "00"]);
    await caption(browser, topic, "After: 19:00 comes from the group Evening.");
  });

  test("the steps, day periods, placeholders, pasted text and right section follow their props", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timePickerChoicesSectionId, topic);
    const page = playwrightPage(hydrated);
    const picker = pickerIn(inSection(page, timePickerChoicesSectionId));

    await caption(browser, topic, "Before: the hours are 09.");
    await hoursOf(picker("steps")).click();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowUp");
    await expect.poll(() => fieldsOf(picker("steps"))).toEqual(["12", "15"]);
    await caption(browser, topic, "After: the arrow keys step by 3 hours and by 15 minutes.");

    expect(await fieldsOf(picker("labels"))).toEqual(["06", "30", timePickerPeriods.pm]);
    expect(await eachField(picker("empty"), (each) => each.getAttribute("placeholder"))).toEqual([
      "hh",
      "mm",
      "ss",
    ]);
    expect(await hoursOf(picker("digits")).getAttribute("placeholder")).toBe("----");

    await hoursOf(picker("paste")).evaluate((input) => {
      const paste = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
      Object.defineProperty(paste, "clipboardData", { value: { getData: () => "18h45" } });
      input.dispatchEvent(paste);
    });
    await expect.poll(() => fieldsOf(picker("paste"))).toEqual(["18", "45"]);
    await caption(browser, topic, "After: the pasted text 18h45 fills both fields.");

    const clear = { name: timePickerNames.clear, exact: true };
    const both = withItsRightSection(picker("both"));
    const unit = withItsRightSection(picker("unit"));
    expect(await unit.getByText("h", { exact: true }).count()).toBe(1);
    expect(await unit.getByRole("button", clear).count()).toBe(0);
    await both.getByRole("button", clear).click();
    await expect.poll(() => fieldsOf(picker("both"))).toEqual(["", ""]);
    expect(await both.getByRole("button", clear).count()).toBe(0);
    expect(await both.getByText("h", { exact: true }).count()).toBe(1);
    await caption(browser, topic, "After: the clear button leaves, and the unit stays.");
  });

  test("the lists run from the last time to the first, in the height and with the scroll bar that the app asks for", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timePickerChoicesSectionId, topic);
    const page = playwrightPage(hydrated);
    const picker = pickerIn(inSection(page, timePickerChoicesSectionId));
    const dropdown = openDropdown(page);
    const list = dropdown.locator(`.${stableClass(component, "scrollarea")}`).first();
    const scrollBar = list.locator(
      `.${stableClass("ScrollArea", "scrollbar")}[data-orientation="vertical"]`,
    );

    await hoursOf(picker("wide")).click();
    await expect.poll(() => list.getByRole("button").first().textContent()).toBe("01");
    expect(await scrollBar.isVisible()).toBe(false);
    await caption(browser, topic, "Before: the lists of another picker start at 01.");

    await hoursOf(picker("latestFirst")).click();
    await expect.poll(() => list.getByRole("button").first().textContent()).toBe("23");
    expect(await list.evaluate((element) => (element as HTMLElement).offsetHeight)).toBe(
      timePickerListHeight,
    );
    await expect.poll(() => scrollBar.isVisible()).toBe(true);
    await caption(browser, topic, "After: these lists start at 23, lower and with a scroll bar.");
  });

  test("the app fills, reads, empties and focuses a picker from outside", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timePickerChoicesSectionId, topic);
    const page = playwrightPage(hydrated);
    const section = inSection(page, timePickerChoicesSectionId);
    const picker = pickerIn(section)("controlled");
    const value = section.getByRole("status", { name: timePickerActions.value, exact: true });
    const act = (action: keyof typeof timePickerActions) =>
      section.getByRole("button", { name: timePickerActions[action], exact: true }).click();

    expect(await fieldsOf(picker)).toEqual(["09", "15", "AM"]);
    await caption(browser, topic, "Before: the picker starts at 9:15 AM.");
    await act("afternoon");
    await expect.poll(() => fieldsOf(picker)).toEqual(["09", "15", "PM"]);
    await expect.poll(() => value.textContent()).toBe("21:15");
    await caption(browser, topic, "After: a button outside makes it 9:15 PM, 21:15.");
    await act("noon");
    await expect.poll(() => value.textContent()).toBe("12:00");
    await act("open");
    await expect.poll(() => fieldsOf(picker)).toEqual(["12", "", "PM"]);
    await expect.poll(() => value.textContent()).toBe(timePickerActions.none);
    await act("minutes");
    await page.keyboard.type("45");
    await expect.poll(() => value.textContent()).toBe("12:45");
    await caption(browser, topic, "After: a button moved the focus, and 45 fills the minutes.");
    await act("clear");
    await expect.poll(() => fieldsOf(picker)).toEqual(["", "", ""]);
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.getAttribute("aria-label")))
      .toBe(timePickerNames.hours);
    await caption(browser, topic, "After: a button outside empties it and focuses the hours.");
  });

  test("the lists take no hour outside the limits, and Escape closes them", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timePickerChoicesSectionId, topic);
    const page = playwrightPage(hydrated);
    const picker = pickerIn(inSection(page, timePickerChoicesSectionId))("limited");
    const dropdown = openDropdown(page);
    const hour = (name: string) => dropdown.getByRole("button", { name, exact: true }).first();

    await hoursOf(picker).click();
    await expect.poll(() => dropdown.count()).toBe(1);
    await hour("09").click({ force: true });
    expect(await hour("09").getAttribute("aria-disabled")).toBe("true");
    expect(await fieldsOf(picker)).toEqual(["", ""]);
    await caption(browser, topic, "Before: a press on 09, before the first hour, does nothing.");
    await hour("10").click();
    await expect.poll(() => fieldsOf(picker)).toEqual(["10", ""]);
    await caption(browser, topic, "After: 10 is taken.");
    await page.keyboard.press("Escape");
    await expect.poll(() => dropdown.count()).toBe(0);
    await caption(browser, topic, "After: Escape closes the lists.");
  });

  test("the app moves the focus to each field, gives it a title and hears when the picker is entered and left", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timePickerChoicesSectionId, topic);
    const page = playwrightPage(hydrated);
    const section = inSection(page, timePickerChoicesSectionId);
    const picker = pickerIn(section)("reached");
    const said = section.getByRole("status", { name: timePickerReach.said, exact: true });
    const go = (part: keyof typeof timePickerHints) =>
      section.getByRole("button", { name: timePickerReach[part], exact: true });

    await caption(browser, topic, "Before: the app has heard nothing.");
    expect(await said.textContent()).toBe("");
    for (const part of ["hours", "minutes", "seconds", "amPm"] as const) {
      await go(part).click();
      await expect
        .poll(() => page.evaluate(() => document.activeElement?.getAttribute("title")))
        .toBe(timePickerHints[part]);
      await expect.poll(() => said.textContent()).toBe(timePickerReach.entered);
    }
    await caption(browser, topic, "After: each button moves the focus to its field.");

    await go("seconds").click();
    await page.keyboard.press("ArrowUp");
    await expect.poll(() => fieldsOf(picker)).toEqual(["09", "00", "30", "AM"]);
    await go("seconds").focus();
    await expect.poll(() => said.textContent()).toBe(timePickerReach.left);
    await caption(
      browser,
      topic,
      "After: the seconds step by ten, and the app hears the picker left.",
    );
  });

  test("one Escape closes the lists of a picker in a Modal, and the next one closes the Modal", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timePickerChoicesSectionId, topic);
    const page = playwrightPage(hydrated);
    const section = inSection(page, timePickerChoicesSectionId);
    const booking = inSection(page, timePickerChoicesPortal).getByRole("dialog", {
      name: timePickerBooking.title,
      exact: true,
    });
    const picker = booking.getByRole("group", { name: timePickerBooking.time, exact: true });
    const lists = openDropdown(page);

    await section.getByRole("button", { name: timePickerBooking.open, exact: true }).click();
    await hoursOf(picker).click();
    await expect.poll(() => lists.count()).toBe(1);
    await caption(browser, topic, "前：モーダルの中で、時刻の一覧が開いています。", {
      image: "escape-in-a-modal",
      parts: [hoursOf(picker), lists],
    });
    await page.keyboard.press("Escape");
    await expect.poll(() => lists.count()).toBe(0);
    await page.waitForTimeout(300);
    expect(await booking.isVisible()).toBe(true);
    await caption(browser, topic, "後：Escape を 1 回押すと一覧だけが閉じ、モーダルは残ります。", {
      image: "escape-in-a-modal",
      parts: [hoursOf(picker)],
    });
    await page.keyboard.press("Escape");
    await expect.poll(() => booking.count()).toBe(0);
  });
});
