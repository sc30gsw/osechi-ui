import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  dataGridComponentId,
  dataGridComponentNames,
} from "#/src/sections/data-grid-component-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/DataGridComponentSection.tsx"));

const component = "DataGrid";

function driving(browser: Browser) {
  const section = inSection(playwrightPage(browser), dataGridComponentId);
  const rows = section.locator("tbody").first().locator("tr");
  return {
    rows,
    section,
    table: section.getByRole("table").first(),
    cell: (name: string) => section.getByRole("cell", { name, exact: true }),
    choose: (label: string, option: string) =>
      section.getByLabel(label, { exact: true }).selectOption(option),
    tick: (label: string) => section.getByRole("checkbox", { name: label, exact: true }).check(),
    pay: () => section.getByRole("button", { name: dataGridComponentNames.pay }).click(),
    pressed: () =>
      section.getByRole("status", { name: dataGridComponentNames.pressed }).textContent(),
    third: () => rows.nth(2).locator("td").allTextContents(),
  };
}

describe("DataGrid in a freshly hydrated page", () => {
  test("a payment among a thousand people writes to one cell", async ({ browser, hydrated }) => {
    await focusOn(browser, dataGridComponentId, component);
    const grid = driving(hydrated);
    await grid.choose(dataGridComponentNames.people, "1000");
    await expect.poll(() => grid.rows.count()).toBe(1000);
    expect(await grid.third()).toEqual(["Person 3", "Lagos", "74"]);
    await caption(browser, component, "Before: 1,000 people, and Person 3 has 74.");
    const written = await grid.table.evaluateHandle((table) => {
      const cells = new Set<Element | null>();
      new MutationObserver((records) => {
        for (const { target } of records) {
          cells.add(target instanceof Element ? target : target.parentElement);
        }
      }).observe(table, { attributes: true, characterData: true, childList: true, subtree: true });
      return cells;
    });

    await grid.pay();

    await expect.poll(grid.third).toEqual(["Person 3", "Lagos", "174"]);
    expect(await written.evaluate((cells) => cells.size)).toBe(1);
    await caption(browser, component, "After: Person 3 has 174, and one cell was written to.");
  });

  test("the look of a grid follows its settings", async ({ browser, hydrated }) => {
    await focusOn(browser, dataGridComponentId, component);
    const grid = driving(hydrated);
    const height = () =>
      grid.rows.nth(1).evaluate((row) => Math.round(row.getBoundingClientRect().height));
    expect(await height()).toBe(32);
    await caption(browser, component, "Before: size sm, with no stripes.");

    await grid.choose(dataGridComponentNames.size, "xl");
    await expect.poll(height).toBe(52);
    await grid.tick(dataGridComponentNames.striped);
    await grid.tick(dataGridComponentNames.columnBorders);
    await expect.poll(() => grid.rows.nth(0).getAttribute("data-striped")).toBe("");
    await caption(browser, component, "After: size xl, striped, with lines between the columns.");

    await grid.choose(dataGridComponentNames.people, "0");
    await expect.poll(() => grid.cell("No people yet").isVisible()).toBe(true);
    await caption(browser, component, "With no people the grid shows its empty state.");
  });

  test("a grid with its own colours calls back for a cell and for a row pressed twice", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridComponentId, component);
    const grid = driving(hydrated);
    const touched = () =>
      grid.section.getByRole("status", { name: dataGridComponentNames.touched }).textContent();
    const scrollers = grid.section.locator(".osechi-ScrollArea-root");
    await expect.poll(() => scrollers.count()).toBe(2);
    await grid.cell("Paint").click();
    await expect.poll(touched).toBe("cell note");
    await caption(browser, component, "Before: teal lines, and a press gives the cell.");
    await grid.cell("Paint").dblclick();
    await expect.poll(touched).toBe("twice INV-2");
    await grid.tick(dataGridComponentNames.plain);
    await expect.poll(() => scrollers.count()).toBe(1);
    await caption(browser, component, "After: no lines and no ScrollArea.");
  });

  test("a press on a row names its record", async ({ browser, hydrated }) => {
    await focusOn(browser, dataGridComponentId, component);
    const grid = driving(hydrated);
    await grid.cell("Leeds").click();
    await expect.poll(grid.pressed).toBe("Person 2");
    await caption(browser, component, "A press on the second row gives its record to onRowClick.");
  });
});
