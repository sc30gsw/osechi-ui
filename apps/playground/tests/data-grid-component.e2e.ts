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
    await caption(browser, component, "変更前：1,000 人。Person 3 の残高は 74。");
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
    await caption(browser, component, "変更後：Person 3 の残高は 174。書き換えたマスは 1 つだけ。");
  });

  test("the look of a grid follows its settings", async ({ browser, hydrated }) => {
    await focusOn(browser, dataGridComponentId, component);
    const grid = driving(hydrated);
    const height = () =>
      grid.rows.nth(1).evaluate((row) => Math.round(row.getBoundingClientRect().height));
    expect(await height()).toBe(32);
    await caption(browser, component, "変更前：サイズは sm、しま模様なし。");

    await grid.choose(dataGridComponentNames.size, "xl");
    await expect.poll(height).toBe(52);
    await grid.tick(dataGridComponentNames.striped);
    await grid.tick(dataGridComponentNames.columnBorders);
    await expect.poll(() => grid.rows.nth(0).getAttribute("data-striped")).toBe("");
    await caption(browser, component, "変更後：サイズは xl、しま模様と列の間の線あり。");

    await grid.choose(dataGridComponentNames.people, "0");
    await expect.poll(() => grid.cell("No people yet").isVisible()).toBe(true);
    await caption(browser, component, "0 人のとき：空であることを知らせる。");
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
    await caption(browser, component, "変更前：青緑の線。マスを押すと、そのマスが伝わる。");
    await grid.cell("Paint").dblclick();
    await expect.poll(touched).toBe("twice INV-2");
    await grid.tick(dataGridComponentNames.plain);
    await expect.poll(() => scrollers.count()).toBe(1);
    await caption(browser, component, "変更後：線も専用のスクロールバーもなし。");
  });

  test("a press on a header sorts the people, and a payment moves a row", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridComponentId, component);
    const grid = driving(hydrated);
    const sorted = { image: "header-press", parts: [grid.header("Balance"), grid.rows.first()] };
    await caption(browser, component, "押す前：渡した順に並ぶ。", sorted);
    await grid.header("Balance").click();
    await expect.poll(grid.names).toEqual(["Person 4", "Person 3", "Person 2", "Person 1"]);
    expect(await grid.sorts()).toEqual(["none", "none", "descending"]);
    await caption(browser, component, "Balance を押した後：残高の大きい順に並ぶ。", sorted);
    const person3 = grid.rows.filter({ hasText: "Person 3" });
    const paid = { image: "payment", parts: [person3] };
    await caption(browser, component, "支払う前：Person 3 は残高 74 で 2 行目。", paid);
    await grid.pay();
    await expect.poll(grid.names).toEqual(["Person 3", "Person 4", "Person 2", "Person 1"]);
    await caption(browser, component, "100 を支払った後：Person 3 は残高 174 で先頭に動く。", paid);
  });

  test("the keys sort by one column and then by a second", async ({ browser, hydrated }) => {
    await focusOn(browser, dataGridComponentId, component);
    const grid = driving(hydrated);
    await grid.choose(dataGridComponentNames.people, "1000");
    await expect.poll(() => grid.rows.count()).toBe(1000);
    const keyed = {
      image: "keyboard-sort",
      parts: [grid.header("City"), grid.header("Balance"), grid.rows.first()],
    };
    await caption(browser, component, "キーを押す前：1,000 人が渡した順に並ぶ。", keyed);
    await grid.header("City").focus();
    await hydrated.keyboard.press("Enter");
    await expect.poll(grid.sorts).toEqual(["none", "ascending", "none"]);
    await caption(browser, component, "City で Enter を押した後：City の順に並ぶ。", keyed);
    await grid.header("Balance").focus();
    await hydrated.keyboard.press("Shift+Enter");
    await expect.poll(grid.sorts).toEqual(["none", "ascending", "descending"]);
    const first = async () => await grid.rows.first().locator("td").allTextContents();
    expect(await first()).toEqual(["Person 609", "Haifa", "896"]);
    await caption(
      browser,
      component,
      "Balance で Shift と Enter を押した後：同じ City の中が残高の大きい順。",
      keyed,
    );
  });

  test("a press on a row names its record", async ({ browser, hydrated }) => {
    await focusOn(browser, dataGridComponentId, component);
    const grid = driving(hydrated);
    await grid.table.getByRole("cell", { name: "Leeds", exact: true }).click();
    await expect.poll(grid.pressed).toBe("Person 2");
    await caption(browser, component, "2 行目を押すと、その行のデータが onRowClick に渡る。");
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
    await caption(browser, component, "下キー：フォーカスが 2 行目に移る。");
    await press("End");
    await expect.poll(focused).toBe("person-4");
    await press("ArrowUp");
    await press("Enter");
    await expect.poll(grid.pressed).toBe("Person 3");
    await caption(browser, component, "End と上キーで 3 行目に移り、Enter で押す。");
    await press("Delete");
    await expect.poll(() => grid.rows.count()).toBe(3);
    await expect.poll(tabStops).toEqual(["person-1"]);
    await caption(browser, component, "Delete の後：行が消え、Tab は最初の行に入る。");
    await grid.rows.nth(1).focus();
    await press("Escape");
    await expect.poll(focused).toBe(null);
    expect(await tabStops()).toEqual(["person-2"]);
    await caption(browser, component, "Escape で行から離れ、Tab で同じ行に戻る。");
  });

  test("boxes, clicks and Shift select invoices, but not one that may not be selected", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridComponentId, component);
    const { section } = driving(hydrated);
    const grid = section.getByRole("table").nth(2);
    const boxes = grid.getByRole("checkbox", { name: "Select invoice", exact: true });
    const every = grid.getByRole("checkbox", { name: "Select all invoices", exact: true });
    const row = (number: string) => grid.getByRole("cell", { name: number, exact: true });
    const readout = section.getByRole("status", { name: dataGridComponentNames.selected });
    const selected = () => readout.textContent();
    const whole = (number: string) => grid.getByRole("row").filter({ hasText: number });
    const refused = { image: "refused-box", parts: [whole("INV-3"), readout] };
    expect(await boxes.nth(2).isDisabled()).toBe(true);
    await readout.evaluate((node) => node.scrollIntoView({ block: "center" }));
    await caption(browser, component, "押す前：INV-3 は選べない行。", refused);
    await boxes.nth(2).click({ force: true });
    expect(await selected()).toBe("none");
    await caption(
      browser,
      component,
      "INV-3 のチェックボックスを押した後：何も選ばれない。",
      refused,
    );
    const ranged = { image: "shift-range", parts: [boxes.nth(0), boxes.nth(1), readout] };
    await caption(browser, component, "押す前：どの行も選ばれていない。", ranged);
    await boxes.nth(0).click();
    await expect.poll(selected).toBe("INV-1");
    await caption(
      browser,
      component,
      "INV-1 のチェックボックスを押した後：1 行が選ばれる。",
      ranged,
    );
    await boxes.nth(1).click({ modifiers: ["Shift"] });
    await expect.poll(selected).toBe("INV-1, INV-2");
    expect(await every.isChecked()).toBe(true);
    await caption(
      browser,
      component,
      "Shift を押しながら INV-2 を押した後：2 行が選ばれる。",
      ranged,
    );
    await every.click();
    await expect.poll(selected).toBe("none");
    await row("INV-2").click();
    await expect.poll(selected).toBe("INV-2");
    const alone = { image: "row-click", parts: [whole("INV-1"), whole("INV-2"), readout] };
    await caption(browser, component, "INV-2 の行を押した後：INV-2 が選ばれる。", alone);
    await row("INV-1").click();
    await expect.poll(selected).toBe("INV-1");
    await caption(browser, component, "続けて INV-1 の行を押した後：INV-1 だけが選ばれる。", alone);
    await row("INV-2").click({ modifiers: ["Control"] });
    await expect.poll(selected).toBe("INV-1, INV-2");
    await caption(browser, component, "Ctrl を押しながら INV-2 を押した後：2 行が選ばれる。");
    await section
      .getByRole("checkbox", { name: dataGridComponentNames.oneRow, exact: true })
      .check();
    await expect.poll(() => grid.getByRole("radio").count()).toBe(3);
    await grid.getByRole("radio").nth(1).click();
    await expect.poll(selected).toBe("INV-2");
    await caption(
      browser,
      component,
      "One row at most の後：丸いボタンになり、選べるのは 1 行だけ。",
    );
  });

  test("people in pages: the box takes the page, numbers go on, and a sort shows the first page", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridComponentId, component);
    const { choose, section } = driving(hydrated);
    const grid = section.getByRole("table").last();
    const rows = grid.locator("tbody tr");
    const readout = section.getByRole("status", { name: dataGridComponentNames.page, exact: true });
    const page = () => readout.textContent();
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const next = button(dataGridComponentNames.nextPage);
    const names = () => rows.locator("td:nth-child(3)").allTextContents();
    const numbers = () => rows.locator("td:nth-child(2)").allTextContents();
    const every = grid.getByRole("checkbox", { name: "Select all rows", exact: true });

    const headerBox = grid.locator("thead th").first();
    await rows.last().evaluate((node) => node.scrollIntoView({ block: "end" }));
    const boxed = { image: "page-select", parts: [headerBox, readout, rows.last()] };
    await caption(browser, component, "押す前：1 ページ目に 5 行。どの行も選ばれていない。", boxed);
    await every.click();
    await expect.poll(page).toBe("1 of 3, 5 of 12 selected");
    await caption(
      browser,
      component,
      "見出しのチェックボックスを押した後：このページの 5 行だけが選ばれる。",
      boxed,
    );

    const moved = { image: "page-next", parts: [next, rows.first(), readout] };
    await caption(browser, component, "Next page を押す前：1 ページ目。行番号は 1 から。", moved);
    await next.click();
    await expect.poll(page).toBe("2 of 3, 5 of 12 selected");
    expect(await numbers()).toEqual(["6", "7", "8", "9", "10"]);
    await caption(
      browser,
      component,
      "Next page を押した後：2 ページ目。行番号は 6 から続き、選択は 1 ページ目に残る。",
      moved,
    );

    const resized = { image: "page-size", parts: [rows.first(), readout] };
    await next.click();
    await expect.poll(names).toEqual(["Person 11", "Person 12"]);
    await caption(browser, component, "変更前：5 行ずつの 3 ページ目。先頭は Person 11。", resized);
    await choose(dataGridComponentNames.pageSize, "10");
    await expect.poll(page).toBe("2 of 2, 5 of 12 selected");
    expect(await names()).toEqual(["Person 11", "Person 12"]);
    await caption(
      browser,
      component,
      "10 行ずつに変えた後：2 ページ目になり、Person 11 は見えたまま。",
      resized,
    );

    const header = grid.getByRole("button", { name: "Balance", exact: true });
    const sorted = { image: "page-sort", parts: [header, rows.first(), readout] };
    await caption(browser, component, "並べ替える前：最後のページ。", sorted);
    await header.click();
    await expect.poll(page).toBe("1 of 2, 5 of 12 selected");
    expect((await names())[0]).toBe("Person 12");
    await caption(
      browser,
      component,
      "Balance を押した後：1 ページ目に戻り、残高の大きい順に並ぶ。",
      sorted,
    );

    const hired = { image: "page-new-row", parts: [rows.first(), readout] };
    await next.click();
    await expect.poll(page).toBe("2 of 2, 5 of 12 selected");
    await caption(browser, component, "追加する前：12 人の 2 ページ目。", hired);
    await button(dataGridComponentNames.hire).click();
    await expect.poll(page).toBe("1 of 2, 5 of 13 selected");
    await caption(browser, component, "1 人を追加した後：1 ページ目に戻り、13 人になる。", hired);
  });
});
