import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  dataGridRowOrderId,
  dataGridRowOrderNames,
} from "#/src/sections/data-grid-row-order-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/DataGridRowOrderSection.tsx"));

const component = "DataGrid";

const before = ["harbour", "paper", "north", "lantern", "tide"];

function driving(browser: Browser) {
  const page = playwrightPage(browser);
  const grid = inSection(page, dataGridRowOrderId).getByRole("group", {
    name: dataGridRowOrderNames.songs,
  });
  const song = (id: string) => grid.locator(`[data-row-id="${id}"]`);
  const middleOf = async (id: string) => {
    const box = await song(id).boundingBox();
    if (box === null) throw new Error(`${id} is not on the page.`);
    return box.y + box.height / 2;
  };
  return {
    grid,
    song,
    middleOf,
    handle: (id: string) => song(id).getByRole("button", { name: dataGridRowOrderNames.handle }),
    order: () =>
      grid
        .locator("[data-row-id]")
        .evaluateAll((rows) => rows.map((row) => row.getAttribute("data-row-id"))),
    isFocused: (id: string) => song(id).evaluate((row) => row.contains(document.activeElement)),
    pick: async (id: string) => {
      const box = await song(id).getByRole("button").boundingBox();
      if (box === null) throw new Error(`${id} has no handle.`);
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      return box.x + box.width / 2;
    },
    page,
  };
}

describe("The order of the rows of DataGrid in a freshly hydrated page", () => {
  test("a drag of a handle moves a song, and Escape puts it back", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridRowOrderId, component);
    const { grid, handle, middleOf, order, page, pick, song } = driving(hydrated);
    const drag = { image: "row-order-drag", parts: [handle("harbour"), song("harbour")] };
    await caption(browser, component, "つかむ前：Harbour lights は一番上にある。", drag);
    const x = await pick("harbour");
    await page.mouse.move(x, (await middleOf("north")) + 6, { steps: 8 });
    await expect.poll(order).toEqual(["paper", "north", "harbour", "lantern", "tide"]);
    await caption(
      browser,
      component,
      "動かす間：行が浮き、ほかの行が場所をあける。番号も変わる。",
      drag,
    );
    await page.mouse.up();
    await expect.poll(() => grid.locator("[data-dragging]").count()).toBe(0);
    await caption(browser, component, "放した後：3 番目に入る。", drag);

    const escape = { image: "row-order-escape", parts: [song("paper")] };
    await pick("paper");
    await page.mouse.move(x, await middleOf("tide"), { steps: 8 });
    await expect.poll(order).toEqual(["north", "harbour", "lantern", "tide", "paper"]);
    await caption(browser, component, "一番下まで動かした所。", escape);
    await page.keyboard.press("Escape");
    await expect.poll(order).toEqual(["paper", "north", "harbour", "lantern", "tide"]);
    await page.mouse.up();
    await caption(browser, component, "Escape を押した後：元の場所に戻る。", escape);
  });

  test("the keys move a song, which keeps the focus", async ({ browser, hydrated }) => {
    await focusOn(browser, dataGridRowOrderId, component);
    const { handle, isFocused, order, page, song } = driving(hydrated);
    const keys = { image: "row-order-keys", parts: [song("tide")] };
    expect(await order()).toEqual(before);
    await handle("tide").focus();
    await page.keyboard.press("Space");
    await caption(browser, component, "つまみで Space を押した後：行が浮く。", keys);
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Space");
    await expect.poll(order).toEqual(["harbour", "paper", "tide", "north", "lantern"]);
    expect(await isFocused("tide")).toBe(true);
    await caption(browser, component, "上を 2 回押して Space で置いた後：3 番目に入る。", keys);

    const alt = { image: "row-order-alt", parts: [song("harbour")] };
    await song("harbour").focus();
    await caption(browser, component, "Alt と下を押す前：一番上の行にフォーカスがある。", alt);
    await page.keyboard.press("Alt+ArrowDown");
    await expect.poll(order).toEqual(["paper", "harbour", "tide", "north", "lantern"]);
    await expect.poll(() => isFocused("harbour")).toBe(true);
    await caption(browser, component, "押した後：1 つ下がり、フォーカスも付いていく。", alt);
  });
});
