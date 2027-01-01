import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { dataGridPinsId, dataGridPinsNames } from "#/src/sections/data-grid-pins-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/DataGridPinsSection.tsx"));

const component = "DataGrid";

function driving(browser: Browser) {
  const section = inSection(playwrightPage(browser), dataGridPinsId);
  const viewport = section.locator("[data-scrollarea-viewport]");
  const header = section.locator("thead");
  const nameHeader = section.locator('th[data-column-id="name"]');
  const balanceHeader = section.locator('th[data-column-id="balance"]');
  const row = section.locator('tr[data-row-id="person-5"]');
  const distance = async (part: typeof viewport, side: "x" | "y") => {
    const [inner, outer] = [await part.boundingBox(), await viewport.boundingBox()];
    return inner && outer ? Math.round(inner[side] - outer[side]) : undefined;
  };
  return {
    viewport,
    header,
    nameHeader,
    balanceHeader,
    row,
    sticky: section.getByRole("checkbox", { name: dataGridPinsNames.sticky }),
    name: section.getByRole("combobox", { name: dataGridPinsNames.name }),
    balance: section.getByRole("combobox", { name: dataGridPinsNames.balance }),
    place: section.getByRole("combobox", { name: dataGridPinsNames.row }),
    scrollTo: (left: number, top: number) =>
      viewport.evaluate((element, to) => element.scrollTo(to), { left, top }),
    distance,
  };
}

describe("The pins of DataGrid in a freshly hydrated page", () => {
  test("a pinned column stays while the others scroll under it", async ({ browser, hydrated }) => {
    await focusOn(browser, dataGridPinsId, component);
    const grid = driving(hydrated);
    const pinned = { image: "pin-columns", parts: [grid.nameHeader, grid.balanceHeader] };
    await caption(browser, component, "固定する前：Name は左端、Balance は右の外にある。", pinned);
    await grid.name.selectOption("start");
    await grid.balance.selectOption("end");
    await grid.scrollTo(150, 0);
    await expect.poll(() => grid.distance(grid.nameHeader, "x")).toBe(28);
    await caption(
      browser,
      component,
      "Name を start、Balance を end に固定して横に動かした後：2 列は動かず、間の列だけが下を通る。",
      pinned,
    );
  });

  test("the header stays only while it is asked to", async ({ browser, hydrated }) => {
    await focusOn(browser, dataGridPinsId, component);
    const grid = driving(hydrated);
    const sticky = { image: "sticky-header", parts: [grid.header, grid.sticky] };
    await grid.scrollTo(0, 200);
    await expect.poll(() => grid.distance(grid.header, "y")).toBe(0);
    await caption(browser, component, "付いているとき：下へ動かしても、見出しは上に残る。", sticky);
    await grid.sticky.uncheck();
    await expect.poll(() => grid.distance(grid.header, "y")).toBe(-200);
    await grid.scrollTo(0, 0);
    await caption(
      browser,
      component,
      "外したとき：見出しは行と一緒に動く。先頭へ戻すと見える。",
      sticky,
    );
  });

  test("a pinned row stays over or under the others", async ({ browser, hydrated }) => {
    await focusOn(browser, dataGridPinsId, component);
    const grid = driving(hydrated);
    const pinned = { image: "pin-row", parts: [grid.row, grid.place] };
    await caption(browser, component, "固定する前：5 人目は上から 5 番目にいる。", pinned);
    await grid.place.selectOption("top");
    await grid.scrollTo(0, 200);
    const underTheHeader = await grid.distance(grid.row, "y");
    await grid.scrollTo(0, 240);
    await expect.poll(() => grid.distance(grid.row, "y")).toBe(underTheHeader);
    await caption(browser, component, "top に固定した後：見出しのすぐ下に残る。", pinned);
    await grid.place.selectOption("bottom");
    await grid.scrollTo(0, 100);
    await expect.poll(() => grid.distance(grid.row, "y")).toBeGreaterThan(200);
    await caption(browser, component, "bottom に固定した後：一番下に残る。", pinned);
  });
});
