import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  floatingWindowDimensions,
  floatingWindowNames,
  floatingWindowOffset,
  floatingWindowSectionId,
  floatingWindowStart,
} from "#/src/sections/floating-window-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/FloatingWindowSection.tsx"));

const component = "FloatingWindow";

const { initialWidth, initialHeight, minWidth, minHeight, maxWidth, maxHeight } =
  floatingWindowDimensions;
const { top, left } = floatingWindowStart;

const partsOf = (page: ReturnType<typeof playwrightPage>) => {
  const section = inSection(page, floatingWindowSectionId);
  const portal = inSection(page, `${floatingWindowSectionId}-portal`);
  const list = portal.getByRole("group", { name: floatingWindowNames.window, exact: true });
  const button = (name: string) => section.getByRole("button", { name, exact: true });
  const told = (name: string) => section.getByRole("status", { name, exact: true });
  const box = async () => {
    const found = await list.boundingBox();
    if (found === null) throw new Error("The packing list is not shown.");
    return found;
  };
  const middleOf = async (part: ReturnType<typeof list.getByText>) => {
    const found = await part.boundingBox();
    if (found === null) throw new Error("The part is not shown.");
    return { x: found.x + found.width / 2, y: found.y + found.height / 2 };
  };
  const drag = async (
    part: ReturnType<typeof list.getByText>,
    [x, y]: readonly [number, number],
    held?: () => Promise<void>,
  ) => {
    const from = await middleOf(part);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + x, from.y + y, { steps: 6 });
    await held?.();
    await page.mouse.up();
  };
  return {
    list,
    button,
    drag,
    open: () => button(floatingWindowNames.open).click(),
    titleBar: list.getByText(floatingWindowNames.title, { exact: true }),
    body: list.getByText(/Socks, a towel, the tickets/),
    count: list.getByRole("button", { name: floatingWindowNames.check, exact: true }),
    handle: list.getByRole("separator", { name: floatingWindowNames.handle, exact: true }),
    placeTold: told(floatingWindowNames.place),
    sizeTold: told(floatingWindowNames.size),
    place: async () => {
      const { x, y } = await box();
      return [Math.round(x), Math.round(y)];
    },
    size: async () => {
      const { width, height } = await box();
      return [Math.round(width), Math.round(height)];
    },
  };
};

describe("the floating window on a freshly hydrated page", () => {
  test("it moves by its title bar alone, stops short of the edge of the screen, and goes where the app says", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, floatingWindowSectionId, component);
    const page = playwrightPage(hydrated);
    const { list, open, drag, titleBar, body, count, place, placeTold, button } = partsOf(page);
    await open();
    await expect.poll(place).toEqual([left, top]);

    const moved = { image: "floating-window-drag", parts: [list, placeTold] };
    await caption(browser, component, "ドラッグ前：左から 40、上から 260 の位置にある。", moved);
    await drag(titleBar, [90, 60], async () => {
      expect(await list.getAttribute("data-dragging")).toBe("");
      expect(await list.getByText(/Moving/).count()).toBe(1);
    });
    expect(await list.getByText(/Moving/).count()).toBe(0);
    await caption(browser, component, "見出しをドラッグした後：右下へ動いた。", moved);
    expect(await place()).toEqual([left + 90, top + 60]);
    expect(await placeTold.textContent()).toBe(`${left + 90}, ${top + 60}`);

    await drag(body, [60, 40]);
    await drag(count, [60, 40]);
    expect(await place()).toEqual([left + 90, top + 60]);
    await count.click();
    await expect.poll(() => list.getByText(/Counted 1 times/).count()).toBe(1);

    const atTheEdge = { image: "floating-window-edge", parts: [list] };
    await caption(browser, component, "左へドラッグする前：左から 130 の位置にある。", atTheEdge);
    await drag(titleBar, [-180, 0]);
    await caption(
      browser,
      component,
      "左の端の先までドラッグした後：端から 12 離れて止まった。",
      atTheEdge,
    );
    expect((await place())[0]).toBe(floatingWindowOffset);

    const corner = {
      image: "floating-window-corner",
      parts: [button(floatingWindowNames.corner), list],
    };
    await caption(browser, component, "押す前：左の端にある。", corner);
    await button(floatingWindowNames.corner).click();
    await caption(browser, component, "「To the corner」を押した後：右上の角へ動いた。", corner);
    const width = await page.evaluate(() => document.documentElement.clientWidth);
    expect(await place()).toEqual([
      width - initialWidth - floatingWindowOffset,
      floatingWindowOffset,
    ]);
  });

  test("the arrow keys move it, one axis alone if asked, and not at all once it is held", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, floatingWindowSectionId, component);
    const page = playwrightPage(hydrated);
    const { list, open, place, button } = partsOf(page);
    await open();
    await list.focus();
    const keyed = { image: "floating-window-keys", parts: [list] };
    await caption(browser, component, "キーを押す前：ウィンドウにフォーカスがある。", keyed);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Shift+ArrowDown");
    await expect.poll(place).toEqual([left + 10, top + 50]);
    await caption(browser, component, "→ と Shift+↓ を押した後：右へ 10、下へ 50 動いた。", keyed);

    await button("Sideways only").click();
    await list.focus();
    const sideways = { image: "floating-window-axis", parts: [list] };
    await caption(browser, component, "axis を x にした：まだキーを押していない。", sideways);
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowLeft");
    await expect.poll(place).toEqual([left, top + 50]);
    await caption(
      browser,
      component,
      "↑ と ← を押した後：上へは動かず、左へ 10 動いた。",
      sideways,
    );

    const held = { image: "floating-window-held", parts: [button("Stay where it is"), list] };
    await caption(browser, component, "enabled を切る前：フォーカスの枠がある。", held);
    await button("Stay where it is").click();
    expect(await list.getAttribute("tabindex")).toBeNull();
    await caption(browser, component, "enabled を切った後：Tab で止まらず、動かせない。", held);
  });

  test("its corner resizes it with the pointer and the keys, inside its limits, and leaves it where it is", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, floatingWindowSectionId, component);
    const page = playwrightPage(hydrated);
    const { list, open, drag, handle, place, size, sizeTold } = partsOf(page);
    await open();
    await expect.poll(size).toEqual([initialWidth, initialHeight]);

    const resized = { image: "floating-window-resize", parts: [list, handle, sizeTold] };
    await caption(browser, component, "角をドラッグする前：幅 260、高さ 170。", resized);
    await drag(handle, [60, 40], async () => {
      expect(await handle.getAttribute("data-resizing")).toBe("");
      expect(await sizeTold.textContent()).toBe(`${initialWidth + 60} × ${initialHeight + 40}`);
    });
    await caption(browser, component, "角をドラッグした後：幅 320、高さ 210 になった。", resized);
    expect(await size()).toEqual([initialWidth + 60, initialHeight + 40]);
    expect(await place()).toEqual([left, top]);
    expect(await sizeTold.textContent()).toMatch(/, done$/);

    const keyed = { image: "floating-window-limits", parts: [list, handle] };
    await handle.focus();
    await page.keyboard.press("End");
    await expect.poll(size).toEqual([maxWidth, maxHeight]);
    await caption(browser, component, "End を押した後：最大の幅 420、高さ 320 になった。", keyed);
    await page.keyboard.press("Home");
    await expect.poll(size).toEqual([minWidth, minHeight]);
    await caption(browser, component, "Home を押した後：最小の幅 200、高さ 140 になった。", keyed);
    await page.keyboard.press("ArrowRight");
    await expect.poll(size).toEqual([minWidth + 10, minHeight]);
    await expect.poll(() => handle.getAttribute("aria-valuenow")).toBe(String(minWidth + 10));
    expect(await place()).toEqual([left, top]);
  });
});
