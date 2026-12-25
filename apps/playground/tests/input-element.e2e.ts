import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import {
  inputElementNames,
  inputElementTestId,
  inputElementValues,
  parcelSizes,
} from "#/src/sections/input-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/InputSection.tsx"));

const section = "input";
const [small, large] = parcelSizes;

async function shownFields(page: Page) {
  const fields = inSection(page, section).getByTestId(inputElementTestId);
  await fields.evaluate((node) => node.scrollIntoView({ block: "center" }));
  return fields;
}

describe("Input rendering another element in a freshly hydrated page", () => {
  test("InputBase with component button is a trigger that a click fills in, its label names and a lock disables", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, section, "InputBase");
    const fields = await shownFields(playwrightPage(hydrated));
    const trigger = fields.getByRole("button", { name: inputElementNames.button, exact: true });
    const lock = fields.getByRole("checkbox", { name: inputElementNames.lock, exact: true });

    await caption(browser, "InputBase", "Before: the field is a button and shows its placeholder.");
    expect(await trigger.textContent()).toBe(inputElementValues.unpicked);
    const id = (await trigger.getAttribute("id")) ?? "";
    expect(await trigger.getAttribute("aria-describedby")).toBe(`${id}-description`);
    expect(await trigger.getAttribute("type")).toBe("button");

    await trigger.click();
    await expect.poll(() => trigger.textContent()).toBe(inputElementValues.picked);
    await caption(browser, "InputBase", "After: a click filled the button in.");

    await lock.check();
    await expect.poll(() => trigger.isDisabled()).toBe(true);
    expect(await trigger.getAttribute("data-disabled")).toBe("");
    await caption(browser, "InputBase", "Locked: disabled reaches the button.");

    await lock.uncheck();
    await expect.poll(() => trigger.isDisabled()).toBe(false);
    await caption(browser, "InputBase", "Unlocked: the button works again.");
    await trigger.click();
    await expect.poll(() => trigger.textContent()).toBe(inputElementValues.unpicked);
  });

  test("Input with component textarea takes several lines, keeps the wrapper's label and required, and a lock disables it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, section, "Input");
    const fields = await shownFields(playwrightPage(hydrated));
    const notes = fields.getByRole("textbox", { name: inputElementNames.textarea, exact: true });
    const lock = fields.getByRole("checkbox", { name: inputElementNames.lock, exact: true });
    const text = `${inputElementValues.notes}\n${inputElementValues.notes}`;

    await caption(browser, "Input", "Before: the field is an empty textarea with three rows.");
    expect(await notes.evaluate((node) => node.localName)).toBe("textarea");
    expect(await notes.getAttribute("aria-required")).toBe("true");
    expect(await notes.getAttribute("rows")).toBe("3");

    await notes.fill(text);
    await expect.poll(() => notes.inputValue()).toBe(text);
    await caption(browser, "Input", "After: it holds two lines of text.");

    await lock.check();
    await expect.poll(() => notes.isDisabled()).toBe(true);
    await caption(browser, "Input", "Locked: disabled reaches the textarea, which keeps its text.");
    expect(await notes.inputValue()).toBe(text);

    await lock.uncheck();
    await expect.poll(() => notes.isDisabled()).toBe(false);
    await caption(browser, "Input", "Unlocked: the textarea works again.");
  });

  test("InputBase with component select offers its options, describes the choice and a lock disables it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, section, "InputBase");
    const fields = await shownFields(playwrightPage(hydrated));
    const parcel = fields.getByRole("combobox", { name: inputElementNames.select, exact: true });
    const lock = fields.getByRole("checkbox", { name: inputElementNames.lock, exact: true });

    await caption(browser, "InputBase", `Before: the field is a select, set to ${small}.`);
    expect(await parcel.inputValue()).toBe(small);
    const id = (await parcel.getAttribute("id")) ?? "";
    expect(await parcel.getAttribute("aria-describedby")).toBe(`${id}-description`);

    await parcel.selectOption(large);
    await expect.poll(() => parcel.inputValue()).toBe(large);
    await expect
      .poll(() => parcel.getAttribute("aria-describedby"))
      .toBe(`${id}-success ${id}-description`);
    await caption(browser, "InputBase", `After: it is set to ${large}, with a success message.`);

    await lock.check();
    await expect.poll(() => parcel.isDisabled()).toBe(true);
    await caption(browser, "InputBase", "Locked: disabled reaches the select.");

    await lock.uncheck();
    await expect.poll(() => parcel.isDisabled()).toBe(false);
    await caption(browser, "InputBase", "Unlocked: the select works again.");
  });
});
