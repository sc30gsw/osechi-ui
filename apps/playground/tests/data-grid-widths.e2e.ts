import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { dataGridWidthsId, dataGridWidthsNames } from "#/src/sections/data-grid-widths-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { sizeOf } from "#/tests/support/size-of.ts";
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

  test("a bar on the line after a header shows where to drag, with no pointer over it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridWidthsId, component);
    const page = playwrightPage(hydrated);
    const grid = driving(hydrated);
    const barOf = (name: string) =>
      grid.handle(name).evaluate((handle) => ({
        color: getComputedStyle(handle, "::before").backgroundColor,
        opacity: getComputedStyle(handle).opacity,
      }));
    const colourOf = (token: string) =>
      grid.handle("Note").evaluate((handle, name) => {
        const sample = document.createElement("i");
        sample.style.color = `var(${name})`;
        handle.append(sample);
        const { color } = getComputedStyle(sample);
        sample.remove();
        return color;
      }, token);
    const middleOf = async (name: string) => {
      const box = await grid.handle(name).boundingBox();
      return box && box.x + box.width / 2;
    };
    const endOf = async (name: string) => {
      const box = await grid.header(name).boundingBox();
      return box && box.x + box.width;
    };
    const bars = { image: "column-bar", parts: [grid.handle("Note"), grid.handle("Total")] };

    await page.mouse.move(0, 0);
    const atRest = await barOf("Note");
    expect(atRest.opacity).toBe("1");
    expect(await middleOf("Note")).toBeCloseTo((await endOf("Note")) ?? 0, 0);
    await caption(browser, component, "触れる前：動かせる列の境目に棒が見える。", bars);
    await grid.handle("Note").hover();
    await expect.poll(async () => (await barOf("Note")).color).not.toBe(atRest.color);
    await expect
      .poll(async () => (await barOf("Note")).color)
      .toBe(await colourOf("--osechi-color-muted"));
    await expect
      .poll(async () => (await barOf("Note")).color)
      .toBe(await colourOf("--osechi-color-text"));
    await caption(browser, component, "マウスを乗せた後：棒が濃くなる。", bars);
    await grid.drag("Note", 40);
    await expect
      .poll(async () => (await barOf("Note")).color)
      .toBe(await colourOf("--osechi-color-primary-6"));
    await caption(browser, component, "動かす間：棒が強調の色になる。", bars);
    await grid.release();

    await page.mouse.move(0, 0);
    await grid.untick(dataGridWidthsNames.last);
    await expect.poll(grid.handles).toBe(1);
    await grid.press(dataGridWidthsNames.forget);
    const schemes = { image: "column-bar-dark", parts: [grid.handle("Note")] };
    await caption(browser, component, "明るい配色：棒が見える。", schemes);
    await page.evaluate(() => {
      document.documentElement.dataset["osechiColorScheme"] = "dark";
    });
    await expect.poll(async () => (await barOf("Note")).color).not.toBe(atRest.color);
    await expect
      .poll(async () => (await barOf("Note")).color)
      .toBe(await colourOf("--osechi-color-muted"));
    await caption(browser, component, "暗い配色にした後：棒は暗い地の上でも見える。", schemes);
  });

  test("the area to drag leaves the next label free, and is wider on a phone", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridWidthsId, component);
    const page = playwrightPage(hydrated);
    const grid = driving(hydrated);
    if (browser.name === "chromium") {
      const session = await page.context().newCDPSession(page);
      await session.send("Emulation.setDeviceMetricsOverride", {
        width: 400,
        height: 800,
        deviceScaleFactor: 1,
        mobile: true,
      });
      await session.send("Emulation.setTouchEmulationEnabled", { enabled: true });
      await expect.poll(async () => (await sizeOf(grid.handle("Note"))).width).toBe(20);
    }
    const area = await grid.handle("Note").boundingBox();
    const label = await grid
      .header("Total")
      .locator(".osechi-DataGrid-headerLabel")
      .evaluate((element) => {
        const text = document.createRange();
        text.selectNodeContents(element);
        return text.getBoundingClientRect().left;
      });
    expect((area?.x ?? 0) + (area?.width ?? 0)).toBeLessThanOrEqual(label + 0.5);
    const phone = { image: "column-bar-phone", parts: [grid.handle("Note"), grid.header("Total")] };
    await caption(browser, component, "電話の幅：押せる範囲が広い。見出しには重ならない。", phone);
    await grid.drag("Note", 40);
    await grid.release();
    await expect.poll(() => grid.widthOf("Note")).toBe(160);
    await caption(browser, component, "端を右へ 40 動かした後：Note が広がる。", phone);
  });
});
