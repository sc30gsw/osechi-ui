import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { dataGridFooterNames as gridNames } from "#/src/sections/data-grid-footer-setups.ts";
import {
  dataGridSavedStateId,
  dataGridSavedStateNames,
  teapotsKey,
} from "#/src/sections/data-grid-saved-state-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/DataGridSavedStateSection.tsx"));

const component = "createDataGridState";

function driving(browser: Browser) {
  const section = inSection(playwrightPage(browser), dataGridSavedStateId);
  const grid = section.locator(".osechi-DataGrid-root");
  return {
    boxes: grid.getByRole("checkbox", { name: "Select row", exact: true }),
    forget: section.getByRole("button", { name: dataGridSavedStateNames.forget, exact: true }),
    grid,
    header: (name: string) => grid.getByRole("button", { name, exact: true }),
    kept: () =>
      playwrightPage(browser).evaluate((key) => localStorage.getItem(key) ?? "", teapotsKey),
    made: () => grid.locator('td[data-column-id="made"]').allTextContents(),
    next: grid.getByRole("button", { name: gridNames.next, exact: true }),
  };
}

describe("A DataGrid that remembers its state in a freshly hydrated page", () => {
  test("the order, the page and the ticked row are there after the page is loaded again", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridSavedStateId, component);
    const { boxes, grid, header, kept, made, next } = driving(hydrated);
    const shown = { image: "saved-state", parts: [grid] };
    await caption(browser, component, "操作の前：行は元の順に並び、1 ページ目が見える。", shown);
    await header("Made").click();
    await expect.poll(made).toEqual(["1955", "1901", "1890"]);
    await next.click();
    await expect.poll(made).toEqual(["1840", "1720", "1688"]);
    await boxes.nth(1).click();
    await expect.poll(kept).toContain('"t3":true');
    await caption(
      browser,
      component,
      "操作の後：Made の新しい順に並べ、2 ページ目に移り、1 行を選んだ。",
      shown,
    );
    await hydrated.reload();
    await expect.poll(made).toEqual(["1840", "1720", "1688"]);
    expect(await boxes.nth(1).isChecked()).toBe(true);
    await focusOn(browser, dataGridSavedStateId, component);
    await caption(
      browser,
      component,
      "ページを読み込み直した後：並び順、ページ、選んだ行が元のまま。",
      shown,
    );
  });

  test("a grid whose state was forgotten starts as the app made it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridSavedStateId, component);
    const { forget, grid, header, kept, made } = driving(hydrated);
    await header("Made").click();
    await expect.poll(kept).toContain('"made"');
    const shown = { image: "saved-state-forgotten", parts: [grid] };
    await caption(browser, component, "消す前：Made の新しい順に並ぶ。", shown);
    await forget.click();
    expect(await kept()).toBe("");
    await hydrated.reload();
    await expect.poll(made).toEqual(["1890", "1955", "1720"]);
    await focusOn(browser, dataGridSavedStateId, component);
    await caption(browser, component, "消してから読み込み直した後：行は元の順に戻る。", shown);
  });
});
