import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  dataGridToolbarId,
  dataGridToolbarNames,
} from "#/src/sections/data-grid-toolbar-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/DataGridToolbarSection.tsx"));

const component = "DataGrid";

function driving(browser: Browser) {
  const section = inSection(playwrightPage(browser), dataGridToolbarId);
  const all = section.getByRole("group", { name: dataGridToolbarNames.grid, exact: true });
  const grid = all.getByRole("table");
  const paid = section.getByRole("status", { name: dataGridToolbarNames.paid, exact: true });
  return {
    count: all.getByText(/rows$/),
    grid,
    none: section.getByRole("button", { name: dataGridToolbarNames.none, exact: true }),
    paid: () => paid.textContent(),
    placement: section.getByRole("combobox", { name: dataGridToolbarNames.placement, exact: true }),
    search: all.getByRole("textbox", { name: dataGridToolbarNames.search, exact: true }),
    rows: grid.locator("tbody tr"),
    boxes: grid.getByRole("checkbox", { name: "Select row", exact: true }),
    pay: all.getByRole("button", { name: dataGridToolbarNames.pay, exact: true }),
    clear: all.getByRole("button", { name: dataGridToolbarNames.clear, exact: true }),
  };
}

describe("The toolbar of DataGrid in a freshly hydrated page", () => {
  test("a search leaves fewer people, and the bar takes the toolbar's place while rows are chosen", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridToolbarId, component);
    const { boxes, clear, count, grid, paid, pay, rows, search } = driving(hydrated);
    const searched = { image: "toolbar-search", parts: [search, count, grid] };
    await caption(browser, component, "検索の前：5 人。", searched);
    await search.fill("person 1");
    await expect.poll(() => rows.count()).toBe(1);
    await caption(browser, component, "person 1 で検索した後：1 人だけ残る。", searched);
    await search.fill("");
    await expect.poll(() => rows.count()).toBe(5);

    await caption(browser, component, "選ぶ前：ツールバーに検索がある。", {
      image: "toolbar-selection",
      parts: [search, boxes.first()],
    });
    await boxes.nth(0).click();
    await boxes.nth(1).click();
    await expect.poll(() => search.isVisible()).toBe(false);
    await caption(browser, component, "2 人を選んだ後：選択バーがツールバーと入れ替わる。", {
      image: "toolbar-selection",
      parts: [pay, boxes.first()],
    });
    await pay.click();
    await expect.poll(paid).toContain(",");
    await expect.poll(() => search.isVisible()).toBe(true);
    await expect.poll(() => clear.isVisible()).toBe(false);
    await caption(browser, component, "支払うと選択が消え、検索が戻る。");
  });

  test("a floating bar leaves the search on show, and its cross clears the choice", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridToolbarId, component);
    const { boxes, clear, none, pay, placement, search } = driving(hydrated);
    await boxes.first().click();
    await expect.poll(() => search.isVisible()).toBe(false);
    const cleared = "toolbar-clear";
    await caption(browser, component, "× のあるバー。", { image: cleared, parts: [clear] });
    await caption(browser, component, "× を消し、言葉のボタンを置いたバー。", {
      image: cleared,
      parts: [none],
    });
    const floats = { image: "toolbar-floats", parts: [boxes.first(), pay] };
    await caption(browser, component, "浮かせる前：バーはツールバーの場所にある。", floats);
    await placement.selectOption({ label: dataGridToolbarNames.under });
    await expect.poll(() => pay.isVisible()).toBe(true);
    await expect.poll(() => search.isVisible()).toBe(true);
    const floating = { image: "toolbar-floating", parts: [search, pay] };
    await caption(browser, component, "浮かせた後：バーは表の下に出る。", floats);
    await caption(browser, component, "表の下に浮くバー：検索は残る。", floating);

    await placement.selectOption({ label: dataGridToolbarNames.window });
    const page = playwrightPage(browser);
    await expect
      .poll(async () => {
        const [box, height] = [
          await pay.boundingBox(),
          await page.evaluate(() => window.innerHeight),
        ];
        return box !== null && height - (box.y + box.height) < 40;
      })
      .toBe(true);
    await caption(browser, component, "画面の下に浮くバー：スクロールしても見える。", floating);
    await clear.click();
    await expect.poll(() => pay.isVisible()).toBe(false);
    await caption(browser, component, "× を押すと選択が消え、バーも消える。");
  });
});
