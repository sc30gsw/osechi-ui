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
    header: (name: string) => section.getByRole("button", { name, exact: true }).first(),
    sorts: () =>
      section
        .locator("thead")
        .first()
        .locator("th")
        .evaluateAll((all) => all.map((header) => header.getAttribute("aria-sort"))),
    names: () => rows.locator("td:first-child").allTextContents(),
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

  test("a press on a header sorts the people, and a payment moves a row", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridComponentId, component);
    const grid = driving(hydrated);
    await caption(browser, component, "Before: the people stand in the order given.");
    await grid.header("Balance").click();
    await expect.poll(grid.names).toEqual(["Person 4", "Person 3", "Person 2", "Person 1"]);
    expect(await grid.sorts()).toEqual(["none", "none", "descending"]);
    await caption(browser, component, "After: the highest balance stands first.");
    await grid.pay();
    await expect.poll(grid.names).toEqual(["Person 3", "Person 4", "Person 2", "Person 1"]);
    await caption(browser, component, "Person 3 is paid 100 and moves to the first row.");
  });

  test("the keys sort by one column and then by a second", async ({ browser, hydrated }) => {
    await focusOn(browser, dataGridComponentId, component);
    const grid = driving(hydrated);
    await grid.choose(dataGridComponentNames.people, "1000");
    await expect.poll(() => grid.rows.count()).toBe(1000);
    await grid.header("City").focus();
    await hydrated.keyboard.press("Enter");
    await expect.poll(grid.sorts).toEqual(["none", "ascending", "none"]);
    await caption(browser, component, "Enter on City sorts a thousand people by city.");
    await grid.header("Balance").focus();
    await hydrated.keyboard.press("Shift+Enter");
    await expect.poll(grid.sorts).toEqual(["none", "ascending", "descending"]);
    const first = async () => await grid.rows.first().locator("td").allTextContents();
    expect(await first()).toEqual(["Person 609", "Haifa", "896"]);
    await caption(browser, component, "Shift and Enter on Balance sorts each city by balance.");
  });

  test("a press on a row names its record", async ({ browser, hydrated }) => {
    await focusOn(browser, dataGridComponentId, component);
    const grid = driving(hydrated);
    await grid.cell("Leeds").click();
    await expect.poll(grid.pressed).toBe("Person 2");
    await caption(browser, component, "A press on the second row gives its record to onRowClick.");
  });

  test("the keys move over the rows, and one row stays the tab stop when the one with focus goes", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridComponentId, component);
    const grid = driving(hydrated);
    const press = (key: string) => hydrated.keyboard.press(key);
    const focused = () =>
      hydrated.evaluate(() => document.activeElement?.getAttribute("data-row-id") ?? null);
    const tabStops = () =>
      grid.rows.evaluateAll((rows) =>
        rows.flatMap((row) => ((row as HTMLElement).tabIndex === 0 ? [row.dataset.rowId] : [])),
      );
    expect(await tabStops()).toEqual(["person-1"]);
    await grid.rows.first().focus();
    await press("ArrowDown");
    await expect.poll(focused).toBe("person-2");
    await caption(browser, component, "Before: Down moves focus to the second row.");
    await press("End");
    await expect.poll(focused).toBe("person-4");
    await press("ArrowUp");
    await press("Enter");
    await expect.poll(grid.pressed).toBe("Person 3");
    await caption(browser, component, "End and Up reach the third row, and Enter presses it.");
    await press("Delete");
    await expect.poll(() => grid.rows.count()).toBe(3);
    await expect.poll(tabStops).toEqual(["person-1"]);
    await caption(
      browser,
      component,
      "After: Delete takes it out, and Tab enters at the first row.",
    );
    await grid.rows.nth(1).focus();
    await press("Escape");
    await expect.poll(focused).toBe(null);
    expect(await tabStops()).toEqual(["person-2"]);
    await caption(browser, component, "Escape leaves the row, and Tab goes back to it.");
  });

  test("boxes, clicks and Shift select invoices, but not one that may not be selected", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridComponentId, component);
    const { section } = driving(hydrated);
    const grid = section.getByRole("table").last();
    const boxes = grid.getByRole("checkbox", { name: "Select invoice", exact: true });
    const every = grid.getByRole("checkbox", { name: "Select all invoices", exact: true });
    const row = (number: string) => grid.getByRole("cell", { name: number, exact: true });
    const selected = () =>
      section.getByRole("status", { name: dataGridComponentNames.selected }).textContent();
    expect(await boxes.nth(2).isDisabled()).toBe(true);
    await caption(browser, component, "Before: three invoices, and the last cannot be selected.");
    await boxes.nth(0).click();
    await expect.poll(selected).toBe("INV-1");
    await caption(browser, component, "A press on the first box selects its row.");
    await boxes.nth(1).click({ modifiers: ["Shift"] });
    await expect.poll(selected).toBe("INV-1, INV-2");
    expect(await every.isChecked()).toBe(true);
    await caption(browser, component, "Shift takes every row up to the second box.");
    await every.click();
    await expect.poll(selected).toBe("none");
    await row("INV-2").click();
    await expect.poll(selected).toBe("INV-2");
    await row("INV-1").click();
    await expect.poll(selected).toBe("INV-1");
    await caption(browser, component, "A press on a row selects that row alone.");
    await row("INV-2").click({ modifiers: ["Control"] });
    await expect.poll(selected).toBe("INV-1, INV-2");
    await caption(browser, component, "With Ctrl the second row joins the first.");
    await section
      .getByRole("checkbox", { name: dataGridComponentNames.oneRow, exact: true })
      .check();
    await expect.poll(() => grid.getByRole("radio").count()).toBe(3);
    await grid.getByRole("radio").nth(1).click();
    await expect.poll(selected).toBe("INV-2");
    await caption(browser, component, "After: radios, and one row at most is selected.");
  });
});
