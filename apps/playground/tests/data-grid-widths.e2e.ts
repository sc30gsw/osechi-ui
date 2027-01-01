import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { dataGridWidthsId, dataGridWidthsNames } from "#/src/sections/data-grid-widths-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/DataGridWidthsSection.tsx"));

const component = "DataGrid";

function driving(browser: Browser) {
  const page = playwrightPage(browser);
  const section = inSection(page, dataGridWidthsId);
  const header = (name: string) => section.getByRole("columnheader", { name, exact: true });
  const handle = (name: string) => header(name).locator(".osechi-DataGrid-resizeHandle");
  return {
    header,
    handle,
    grid: section.getByRole("table"),
    readout: section.getByRole("status", { name: dataGridWidthsNames.widths }),
    guide: section.locator(".osechi-DataGrid-resizeGuide"),
    handles: () => section.locator(".osechi-DataGrid-resizeHandle").count(),
    widthOf: (name: string) =>
      header(name).evaluate((cell) => Math.round(cell.getBoundingClientRect().width)),
    press: (name: string) => section.getByRole("button", { name, exact: true }).click(),
    tick: (name: string) => section.getByRole("checkbox", { name, exact: true }).check(),
    untick: (name: string) => section.getByRole("checkbox", { name, exact: true }).uncheck(),
    drag: async (name: string, right: number) => {
      const box = await handle(name).boundingBox();
      if (!box) throw new Error(`The header ${name} has no edge to drag.`);
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + right, y, { steps: 6 });
    },
    release: () => page.mouse.up(),
  };
}

describe("The widths of the columns of DataGrid in a freshly hydrated page", () => {
  test("a drag of the edge of a header shows a guide, and the width changes on release", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridWidthsId, component);
    const grid = driving(hydrated);
    const dragged = { image: "column-drag", parts: [grid.header("Note"), grid.readout] };
    expect(await grid.handles()).toBe(2);
    await caption(browser, component, "動かす前：Note の幅は 120。", dragged);
    await grid.drag("Note", 80);
    expect(await grid.guide.isVisible()).toBe(true);
    expect(await grid.widthOf("Note")).toBe(120);
    await caption(browser, component, "端を右へ 80 動かす間：線が新しい端を示す。", dragged);
    await grid.release();
    await expect.poll(() => grid.widthOf("Note")).toBe(200);
    expect(await grid.guide.count()).toBe(0);
    expect(await grid.readout.textContent()).toBe("note 200");
    await caption(browser, component, "離した後：Note の幅が 200 になる。", dragged);

    await grid.drag("Note", 400);
    await grid.release();
    await expect.poll(() => grid.widthOf("Note")).toBe(320);
    await caption(browser, component, "さらに 400 動かしても、上限の 320 で止まる。");
  });

  test("the width changes during the drag, and the columns fit what they show", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridWidthsId, component);
    const grid = driving(hydrated);
    await grid.tick(dataGridWidthsNames.live);
    const live = { image: "column-live", parts: [grid.header("Note"), grid.header("Total")] };
    await caption(browser, component, "動かす前：Note の幅は 120。", live);
    await grid.drag("Note", 100);
    await expect.poll(() => grid.widthOf("Note")).toBe(220);
    await caption(browser, component, "端を動かす間：Note がすぐに広がる。", live);
    await grid.release();

    const fitted = { image: "column-fit", parts: [grid.grid, grid.readout] };
    await grid.press(dataGridWidthsNames.forget);
    await expect.poll(() => grid.readout.textContent()).toBe("none");
    await caption(browser, component, "押す前：長い Note が途中で切れる。", fitted);
    await grid.press(dataGridWidthsNames.fit);
    await expect.poll(() => grid.widthOf("Note")).toBeGreaterThan(200);
    await caption(browser, component, "Fit the columns を押した後：Note が全部見える。", fitted);

    await grid.press(dataGridWidthsNames.forget);
    await grid.handle("Note").dblclick();
    await expect.poll(() => grid.widthOf("Note")).toBeGreaterThan(200);
    expect(await grid.widthOf("Number")).toBe(120);
    await caption(browser, component, "Note の端を 2 回続けて押すと、その列だけが合う。");

    const lastOne = { image: "column-last", parts: [grid.header("Total")] };
    await caption(browser, component, "外す前：最後の列も動かせ、右に空きが残る。", lastOne);
    await grid.untick(dataGridWidthsNames.last);
    await expect.poll(grid.handles).toBe(1);
    await caption(browser, component, "外した後：最後の列が右端まで広がる。", lastOne);
  });
});
