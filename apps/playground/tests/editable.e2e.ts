import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  editableNames,
  editableSectionId,
  emptyDrink,
  firstCups,
  firstDrink,
} from "#/src/sections/editable-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/EditableSection.tsx"));

const component = "Editable";

const partsOf = (page: ReturnType<typeof playwrightPage>) => {
  const section = inSection(page, editableSectionId);
  const button = (name: string) => section.getByRole("button", { name, exact: true });
  const told = section.getByRole("status", { name: editableNames.told, exact: true });
  return {
    keys: page.keyboard,
    preview: (text: string) => button(`${editableNames.label} ${text}`),
    note: section.getByRole("button", { name: new RegExp(`^${editableNames.note} `) }),
    field: section.getByRole("textbox", { name: editableNames.label, exact: true }),
    cups: (text: string) => button(`${editableNames.cups} ${text}`),
    cupsField: section.getByRole("textbox", { name: editableNames.cups, exact: true }),
    noteField: section.getByRole("textbox", { name: editableNames.note, exact: true }),
    button,
    told: () => told.textContent(),
    text: (text: string) => section.getByText(text, { exact: true }),
    setting: (name: string) => section.getByRole("checkbox", { name, exact: true }),
  };
};

describe("the editable on a freshly hydrated page", () => {
  test("a click edits the drink, Enter submits it, Escape gives it back, and leaving the field submits it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, editableSectionId, component);
    const { field, keys, preview, told } = partsOf(playwrightPage(hydrated));
    const focused = (locator: typeof field) =>
      locator.evaluate((element) => element === document.activeElement);

    await caption(browser, component, "Before: the drink shows as text.");
    await preview(firstDrink).click();
    await expect.poll(() => focused(field)).toBe(true);
    await caption(browser, component, "After a click: a field, with its text selected.");
    await keys.type("Black tea");
    await caption(browser, component, "After typing: the text is replaced.");
    await keys.press("Enter");
    await expect.poll(told).toBe("Submitted: Black tea");
    await expect.poll(() => focused(preview("Black tea"))).toBe(true);
    await caption(browser, component, "After Enter: submitted, and the text has the focus.");

    await keys.press("Enter");
    await expect.poll(() => focused(field)).toBe(true);
    await keys.type("Water");
    await caption(browser, component, "After Enter on the text: it is edited again.");
    await keys.press("Escape");
    await expect.poll(told).toBe("Cancelled: Black tea");
    expect(await preview("Black tea").textContent()).toBe("Black tea");
    await caption(browser, component, "After Escape: the text is back.");

    await preview("Black tea").click();
    await keys.type("Milk");
    await keys.press("Shift+Tab");
    await expect.poll(told).toBe("Submitted: Milk");
    expect(await field.count()).toBe(0);
    await caption(browser, component, "After leaving the field: submitted.");
  });

  test("the buttons start, cancel and submit the edit, and give the focus back to the text", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, editableSectionId, component);
    const { button, field, keys, preview, told } = partsOf(playwrightPage(hydrated));

    await caption(browser, component, "Before: only Edit shows.");
    expect(await button("Save").count()).toBe(0);
    await button(editableNames.start).click();
    await field.waitFor();
    expect(await button(editableNames.start).count()).toBe(0);
    await caption(browser, component, "After Edit: Save and Cancel show.");
    await keys.type("Water");
    await button("Cancel").click();
    await expect.poll(told).toBe(`Cancelled: ${firstDrink}`);
    await caption(browser, component, "After Cancel: the text is back.");
    await button(editableNames.start).click();
    await field.waitFor();
    await keys.type("Water");
    await button("Save").click();
    await expect.poll(told).toBe("Submitted: Water");
    await expect
      .poll(() => preview("Water").evaluate((element) => element === document.activeElement))
      .toBe(true);
    await caption(browser, component, "After Save: submitted, and the text has the focus.");
    await button(editableNames.rename).click();
    await preview(emptyDrink).waitFor();
    await caption(browser, component, "After the app clears it: the placeholder shows.");
  });

  test("a note of several lines grows with its text, and Ctrl+Enter submits it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, editableSectionId, component);
    const { keys, note, noteField } = partsOf(playwrightPage(hydrated));
    const height = () => noteField.evaluate((element) => element.getBoundingClientRect().height);

    await note.click();
    await noteField.waitFor();
    await caption(browser, component, "Before: the note has two lines.");
    const twoLines = await height();
    await keys.type("Warm the pot");
    for (const line of ["Add the leaves", "Pour", "Wait"]) {
      await keys.press("Enter");
      await keys.type(line);
    }
    await expect.poll(height).toBeGreaterThan(twoLines);
    await caption(browser, component, "After four lines: Enter adds a line, and the field grows.");
    await keys.press("Control+Enter");
    await expect.poll(() => note.textContent()).toBe("Warm the pot\nAdd the leaves\nPour\nWait");
    await caption(browser, component, "After Ctrl+Enter: submitted.");
  });

  test("the settings take the double click, Enter alone, and read-only", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, editableSectionId, component);
    const { button, field, keys, preview, setting, text } = partsOf(playwrightPage(hydrated));

    await setting(editableNames.dblclick).check();
    await preview(firstDrink).click();
    expect(await field.count()).toBe(0);
    await caption(browser, component, "With a double click asked for: one click edits nothing.");
    await preview(firstDrink).dblclick();
    await field.waitFor();
    await caption(browser, component, "After a double click: it is edited.");
    await keys.press("Escape");
    await setting(editableNames.dblclick).uncheck();

    await setting(editableNames.keepsOnBlur).check();
    await preview(firstDrink).click();
    await field.waitFor();
    await keys.press("Shift+Tab");
    expect(await field.count()).toBe(1);
    await caption(browser, component, "With Enter alone: leaving the field keeps the edit.");
    await button("Cancel").click();
    await preview(firstDrink).waitFor();
    await setting(editableNames.keepsOnBlur).uncheck();

    await setting(editableNames.locked).check();
    await expect.poll(() => button(editableNames.start).isDisabled()).toBe(true);
    await text(firstDrink).click();
    expect(await field.count()).toBe(0);
    await caption(browser, component, "Read-only: neither the text nor Edit starts an edit.");
  });

  test("a text that the app holds takes only what the app takes, gives the focus to the app's button, and is not edited while disabled", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, editableSectionId, component);
    const { button, cups, cupsField, keys, setting } = partsOf(playwrightPage(hydrated));

    await cups(firstCups).click();
    await cupsField.waitFor();
    await caption(browser, component, "Before: the app holds the number of cups.");
    await keys.type("1a2");
    await expect.poll(() => cupsField.inputValue()).toBe("12");
    await caption(browser, component, "After typing 1a2: the app takes the digits.");
    await keys.press("Enter");
    await cups("12").waitFor();
    await expect
      .poll(() =>
        button(editableNames.order).evaluate((element) => element === document.activeElement),
      )
      .toBe(true);
    await caption(browser, component, "After Enter: the app's button has the focus.");
    await setting(editableNames.soldOut).check();
    await expect.poll(() => cups("12").getAttribute("aria-disabled")).toBe("true");
    await cups("12").click({ force: true });
    expect(await cupsField.count()).toBe(0);
    await caption(browser, component, "Disabled: a press edits nothing.");
  });
});
