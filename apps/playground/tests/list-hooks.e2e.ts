import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator } from "playwright";
import { listHooksNames } from "#/src/sections/list-hooks-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/ListHooksSection.tsx"));

const sectionId = "list-hooks";

function button(section: Locator, name: string): Locator {
  return section.getByRole("button", { name, exact: true });
}

function focusedText(section: Locator): Promise<string | undefined> {
  return section.evaluate(() => document.activeElement?.textContent ?? undefined);
}

describe("the list hooks on a freshly hydrated page", () => {
  test("createRovingIndex gives the toolbar one tab stop that the arrow keys, Home and End move, over a disabled item and round the ends", async ({
    browser,
    hydrated,
  }) => {
    const name = "createRovingIndex";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const tabStop = section.getByTestId(listHooksNames.tabStop);
    const press = async (key: string) => {
      await page.keyboard.press(key);
      return [await focusedText(section), await tabStop.textContent()];
    };

    expect(await tabStop.textContent()).toBe("Bold");
    await caption(browser, name, "Before: Tab enters the toolbar at Bold.");
    await section.getByLabel(listHooksNames.disablesItalic, { exact: true }).focus();
    expect(await press("Tab")).toEqual(["Bold", "Bold"]);
    expect(await press("ArrowRight")).toEqual(["Italic", "Italic"]);
    await caption(
      browser,
      name,
      "After the right arrow key: focus and the tab stop are on Italic.",
    );
    expect(await press("ArrowLeft")).toEqual(["Bold", "Bold"]);
    expect(await press("ArrowLeft")).toEqual(["Strikethrough", "Strikethrough"]);
    await caption(browser, name, "After two left arrow keys: focus went round to Strikethrough.");
    expect(await press("Home")).toEqual(["Bold", "Bold"]);

    await section.getByLabel(listHooksNames.disablesItalic, { exact: true }).check();
    await button(section, "Bold").focus();
    expect(await press("ArrowRight")).toEqual(["Underline", "Underline"]);
    await caption(
      browser,
      name,
      "With Italic disabled: the right arrow key goes from Bold to Underline.",
    );
    expect(await press("Tab")).toEqual(["", "Underline"]);
    expect(await press("Shift+Tab")).toEqual(["Underline", "Underline"]);
    await caption(browser, name, "After Tab out and back: focus returns to Underline.");
  });

  test("createRovingIndex moves the tab stop off an item that is disabled", async ({
    browser,
    hydrated,
  }) => {
    const name = "createRovingIndex";
    await focusOn(browser, sectionId, name);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const tabStop = section.getByTestId(listHooksNames.tabStop);

    await button(section, "Italic").click();
    await expect.poll(() => tabStop.textContent()).toBe("Italic");
    await caption(browser, name, "Before: a click put the tab stop on Italic.");
    await section.getByLabel(listHooksNames.disablesItalic, { exact: true }).check();
    await expect.poll(() => tabStop.textContent()).toBe("Bold");
    expect(await button(section, "Italic").getAttribute("tabindex")).toBe("-1");
    await caption(browser, name, "After Italic is disabled: the tab stop is on Bold.");
  });

  test("createPagination shows the pages around the active one with dots, and moves by a page and to the ends", async ({
    browser,
    hydrated,
  }) => {
    const name = "createPagination";
    await focusOn(browser, sectionId, name);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const pages = section.getByRole("navigation", { name: listHooksNames.pages, exact: true });
    const row = async () => (await pages.locator("> *").allTextContents()).join(" ");
    const shown = section.getByTestId(listHooksNames.shownPage);

    expect(await row()).toBe("First Previous page 1 2 3 4 5  …  10 Next page Last");
    await caption(browser, name, "Before: page 1, with dots before page 10.");
    await button(pages, "5").click();
    await expect.poll(row).toBe("First Previous page 1  …  4 5 6  …  10 Next page Last");
    expect(await button(pages, "5").getAttribute("aria-current")).toBe("page");
    await caption(browser, name, "After a click on 5: pages 4 to 6, with dots on both sides.");
    await button(pages, listHooksNames.next).click();
    await expect.poll(() => shown.textContent()).toBe("6");
    await button(pages, listHooksNames.last).click();
    await expect.poll(row).toBe("First Previous page 1  …  6 7 8 9 10 Next page Last");
    await caption(browser, name, "After Last: page 10, with dots after page 1.");
    await button(pages, listHooksNames.next).click();
    await button(pages, listHooksNames.previous).click();
    await expect.poll(() => shown.textContent()).toBe("9");
    await caption(
      browser,
      name,
      "Next page on the last page stayed there, so Previous page shows page 9.",
    );
  });

  test("createSelection keeps the rows selected on one page while another is shown, and says whether every row or some row is selected", async ({
    browser,
    hydrated,
  }) => {
    const name = "createSelection";
    await focusOn(browser, sectionId, name);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const selected = section.getByTestId(listHooksNames.selected);
    const everyRow = section.getByLabel(listHooksNames.everyRow, { exact: true });
    const checks = () =>
      everyRow.evaluate((box: HTMLInputElement) => [box.checked, box.indeterminate]);

    expect([await selected.textContent(), await checks()]).toEqual(["none", [false, false]]);
    await caption(browser, name, "Before: no row is selected.");
    await section.getByLabel("Invoice 2", { exact: true }).check();
    await expect.poll(() => selected.textContent()).toBe("Invoice 2");
    await expect.poll(checks).toEqual([false, true]);
    await caption(browser, name, "After Invoice 2: some rows of the page are selected.");
    await everyRow.click();
    await expect.poll(() => selected.textContent()).toBe("Invoice 1, Invoice 2, Invoice 3");
    await expect.poll(checks).toEqual([true, false]);
    await caption(browser, name, "After the box for every row: all three are selected.");
    await button(section, listHooksNames.next).click();
    await expect.poll(checks).toEqual([false, false]);
    expect(await selected.textContent()).toBe("Invoice 1, Invoice 2, Invoice 3");
    await caption(
      browser,
      name,
      "On page 2: no row of it is selected, and page 1's rows are kept.",
    );
    await button(section, listHooksNames.clear).click();
    await expect.poll(() => selected.textContent()).toBe("none");
    await caption(browser, name, "After Clear the selection: none.");
  });
});
