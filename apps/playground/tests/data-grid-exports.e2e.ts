import { readFile } from "node:fs/promises";
import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  dataGridExportsId,
  dataGridExportsNames,
} from "#/src/sections/data-grid-exports-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/DataGridExportsSection.tsx"));

const component = "DataGrid";

const everyLine = [
  "Number,Note,Total",
  "INV-1,Two boxes of bolts and a box of nuts,118",
  "INV-2,Paint,41",
  "INV-3,Late,7",
];
const twoFromTheLeast = [everyLine[0], everyLine[3], everyLine[1]].join("\n");

function driving(browser: Browser) {
  const page = playwrightPage(browser);
  const section = inSection(page, dataGridExportsId);
  const text = section.getByRole("status", { name: dataGridExportsNames.text, exact: true });
  return {
    page,
    section,
    text,
    grid: section.getByRole("table"),
    written: () => text.textContent(),
    press: (name: string) => section.getByRole("button", { name, exact: true }).click(),
    box: (row: number) =>
      section.getByRole("checkbox", { name: "Select row", exact: true }).nth(row),
    onlySelected: section.getByRole("checkbox", {
      name: dataGridExportsNames.selected,
      exact: true,
    }),
    saved: async (name: string) => {
      const download = page.waitForEvent("download");
      await section.getByRole("button", { name, exact: true }).click();
      const file = await download;
      return { name: file.suggestedFilename(), text: await readFile(await file.path(), "utf8") };
    },
  };
}

describe("The exports of DataGrid in a freshly hydrated page", () => {
  test("the rows are saved in the order of the sorting, all of them or the selected ones", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridExportsId, component);
    const grid = driving(hydrated);
    const sorted = { image: "export-sorted", parts: [grid.grid, grid.text] };
    expect(await grid.written()).toBe(everyLine.join("\n"));
    await caption(browser, component, "並べ替える前：3 行が元の順に出る。", sorted);
    await grid.press("Total");
    await grid.press("Total");
    await expect
      .poll(grid.written)
      .toBe([everyLine[0], ...everyLine.slice(1).reverse()].join("\n"));
    await caption(browser, component, "Total で並べ替えた後：同じ順に出る。", sorted);

    const selected = {
      image: "export-selected",
      parts: [grid.box(0), grid.box(2), grid.onlySelected, grid.text],
    };
    await grid.box(0).check();
    await grid.box(2).check();
    await caption(browser, component, "2 行を選ぶ：まだ全部の行が出る。", selected);
    await grid.onlySelected.check();
    await expect.poll(grid.written).toBe(twoFromTheLeast);
    await caption(
      browser,
      component,
      "Only the selected rows を付けた後：2 行だけが出る。",
      selected,
    );

    expect(await grid.saved(dataGridExportsNames.csv)).toEqual({
      name: "invoices.csv",
      text: twoFromTheLeast,
    });
    const excel = await grid.saved(dataGridExportsNames.excel);
    expect(excel.name).toBe("invoices.xls");
    expect(excel.text).toContain('<Data ss:Type="Number">118</Data>');
    await caption(browser, component, "invoices.csv と invoices.xls が保存される。");
  });

  test("a print opens a window with the rows, and it closes when the print is over", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridExportsId, component);
    const grid = driving(hydrated);
    await grid.page.context().addInitScript(() => {
      window.print = () => {};
    });
    const opened = grid.page.waitForEvent("popup");
    await grid.press(dataGridExportsNames.print);
    const printed = await opened;
    await expect.poll(() => printed.title()).toBe(dataGridExportsNames.title);
    expect(await printed.locator("tbody tr").count()).toBe(3);
    expect(await printed.locator("th").allTextContents()).toEqual(["Number", "Note", "Total"]);
    const closed = printed.waitForEvent("close");
    await printed.evaluate(() => {
      setTimeout(() => window.dispatchEvent(new Event("afterprint")));
    });
    await closed;
    await caption(browser, component, "印刷が終わると、印刷用の窓が閉じる。");
  });
});
