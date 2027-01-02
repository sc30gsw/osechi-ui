import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  dataGridExpansionId,
  dataGridExpansionNames,
} from "#/src/sections/data-grid-expansion-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/DataGridExpansionSection.tsx"));

const component = "DataGrid";

function driving(browser: Browser) {
  const page = playwrightPage(browser);
  const section = inSection(page, dataGridExpansionId);
  const people = section.getByRole("group", { name: dataGridExpansionNames.panels, exact: true });
  const folders = section.getByRole("group", { name: dataGridExpansionNames.folders, exact: true });
  const person = (id: number) => people.locator(`[data-row-id="person-${id}"]`);
  const folder = (path: string) => folders.locator(`[data-row-id="${path}"]`);
  return {
    people,
    folders,
    person,
    folder,
    panels: people.locator("[data-expanded-row]"),
    buttonOf: (row: ReturnType<typeof person>) => row.locator("button[aria-expanded]"),
    box: (name: string) => section.getByRole("checkbox", { name, exact: true }),
    press: (key: string) => page.keyboard.press(key),
  };
}

describe("The rows of DataGrid that open in a freshly hydrated page", () => {
  test("a button opens a row to show more about a person", async ({ browser, hydrated }) => {
    await focusOn(browser, dataGridExpansionId, component);
    const grid = driving(hydrated);
    const opened = {
      image: "expansion-panel",
      parts: [grid.buttonOf(grid.person(2)), grid.people],
    };
    expect(await grid.panels.count()).toBe(0);
    await caption(browser, component, "押す前：どの行も閉じている。", opened);
    await grid.buttonOf(grid.person(2)).click();
    await expect.poll(() => grid.panels.textContent()).toContain("Person 2 lives in");
    await caption(browser, component, "矢印を押した後：その人の説明が行の下に出る。", opened);

    const tinted = { image: "expansion-tinted", parts: [grid.person(2), grid.panels] };
    await caption(browser, component, "色を付ける前：行と説明の間に線がある。", tinted);
    await grid.box(dataGridExpansionNames.tinted).check();
    await caption(browser, component, "付けた後：開いた行と説明が同じ色で、線がない。", tinted);

    await grid.person(1).focus();
    await grid.press("Enter");
    await expect.poll(() => grid.panels.count()).toBe(2);
    await grid.press("Enter");
    await expect.poll(() => grid.panels.count()).toBe(1);

    const byPress = { image: "expansion-press", parts: [grid.person(3), grid.people] };
    await grid.person(3).getByText("Person 3", { exact: true }).click();
    expect(await grid.panels.count()).toBe(1);
    await caption(browser, component, "行そのものを押しても、3 人目は開かない。", byPress);
    await grid.box(dataGridExpansionNames.byPress).check();
    await grid.person(3).getByText("Person 3", { exact: true }).click();
    await expect.poll(() => grid.panels.count()).toBe(2);
    await caption(browser, component, "行を押して開く設定：3 人目が開く。", byPress);
  });

  test("a folder shows the folders under it, and lines join them", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridExpansionId, component);
    const grid = driving(hydrated);
    const tree = { image: "expansion-tree", parts: [grid.folders] };
    await caption(browser, component, "開く前：一番上のフォルダーだけが見える。", tree);
    await grid.buttonOf(grid.folder("src")).click();
    await grid.buttonOf(grid.folder("src/parts")).click();
    await expect.poll(() => grid.folder("src/parts/table").count()).toBe(1);
    await caption(
      browser,
      component,
      "src と parts を開いた後：中のフォルダーが 1 段ずつ右に並ぶ。",
      tree,
    );

    const lines = { image: "expansion-lines", parts: [grid.folders] };
    await caption(browser, component, "線あり：どのフォルダーの中かを線がつなぐ。", lines);
    await grid.box(dataGridExpansionNames.lines).uncheck();
    await expect.poll(() => grid.folders.locator("[data-line]").count()).toBe(0);
    await caption(browser, component, "線なし：字下げだけが残る。", lines);
  });
});
