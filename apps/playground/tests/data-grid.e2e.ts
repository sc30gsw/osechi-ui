import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { dataGridNames } from "#/src/sections/data-grid-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/DataGridSection.tsx"));

const sectionId = "data-grid";

function driving(browser: Browser) {
  const section = inSection(playwrightPage(browser), sectionId);
  const rows = section.locator("tbody tr");
  const reading = (name: string) =>
    section.getByRole("status", { name, exact: true }).textContent();
  return {
    rows,
    box: (name: string) => section.getByRole("checkbox", { name: `Select ${name}`, exact: true }),
    choose: (records: string) =>
      section.getByLabel(dataGridNames.size, { exact: true }).selectOption(records),
    press: (name: string) => section.getByRole("button", { name, exact: true }).click(),
    drawn: () => reading(dataGridNames.drawn),
    selected: () => reading(dataGridNames.selected),
    texts: () =>
      rows.evaluateAll((all) =>
        all.map((row) =>
          [...row.children]
            .map((cell) => cell.textContent)
            .join(" ")
            .trim(),
        ),
      ),
  };
}

describe("a table an app draws from createDataGrid in a freshly hydrated page", () => {
  test("an edit among a thousand records changes one cell and draws no other", async ({
    browser,
    hydrated,
  }) => {
    const name = "createDataGrid";
    await focusOn(browser, sectionId, name);
    const grid = driving(hydrated);
    await grid.choose("1000");
    await expect.poll(() => grid.rows.count()).toBe(1000);
    await expect.poll(grid.drawn).toBe("3000");
    expect((await grid.texts())[2]).toBe("Part 3 14 174");
    await caption(browser, name, "Before: 1,000 records are shown and 3,000 cells were drawn.");

    await grid.press(dataGridNames.receive);

    await expect.poll(async () => (await grid.texts())[2]).toBe("Part 3 15 174");
    expect(await grid.drawn()).toBe("3000");
    await caption(browser, name, "After: Part 3 has 15 in stock and no cell was drawn again.");
  });

  test("a selected row stays selected while the records change their order", async ({
    browser,
    hydrated,
  }) => {
    const name = "Selected rows";
    await focusOn(browser, sectionId, name);
    const grid = driving(hydrated);
    await grid.box("Part 2").check();
    await expect.poll(grid.selected).toBe("part-2");
    await caption(browser, name, "Before: Part 2 is selected and stands second.");

    await grid.press(dataGridNames.reverse);

    await expect.poll(async () => (await grid.texts())[3]).toBe("Part 2 7 137");
    expect(await grid.box("Part 2").isChecked()).toBe(true);
    await caption(browser, name, "After: Part 2 stands fourth and is still selected.");

    await grid.press(dataGridNames.toggleTwice);
    expect(await grid.selected()).toBe("part-2");
    expect(await grid.box("Part 1").isChecked()).toBe(false);
    await caption(browser, name, "Two toggles in one press leave Part 1 as it was.");
  });
});
