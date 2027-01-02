import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "Scroller";
const test = base.extend(showsOnly("../src/sections/ScrollerSection.tsx"));

describe("a row of teas wider than its card", () => {
  test("scrolls by its controls, by a drag and by the keyboard, and follows its settings", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "scroller", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "scroller");
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const root = section.locator('[class*="Scroller-root"]').first();
    const container = root.locator('[class*="Scroller-container"]');
    const start = root.locator('[class*="Scroller-control"][data-position="start"]');
    const end = root.locator('[class*="Scroller-control"][data-position="end"]');
    const placed = () => container.evaluate((read) => Math.round(read.scrollLeft));
    const isShown = async (control: typeof start) =>
      (await control.getAttribute("data-hidden")) === null;
    const stands = () =>
      expect
        .poll(() => section.evaluate((read) => read.ownerDocument.getAnimations().length))
        .toBe(0);

    await expect.poll(() => isShown(end)).toBe(true);
    expect(await isShown(start)).toBe(false);

    const pressed = { image: "press-a-control", parts: [root, end] };
    await caption(browser, component, "押す前：右にだけ矢印がある。", pressed);
    await end.click();
    await expect.poll(placed).toBe(200);
    await expect.poll(() => isShown(start)).toBe(true);
    await stands();
    await caption(browser, component, "押した後：200px 進み、左にも矢印が出た。", pressed);

    const dragged = { image: "drag", parts: [root] };
    const box = await button("Hojicha").boundingBox();
    if (box === null) throw new Error("the button is not drawn");
    const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await caption(browser, component, "引く前：200px の所にある。", dragged);
    await page.mouse.move(middle.x, middle.y);
    await page.mouse.down();
    await page.mouse.move(middle.x - 120, middle.y, { steps: 8 });
    await expect.poll(placed).toBe(320);
    await page.mouse.up();
    await caption(browser, component, "左へ引いた後：中身が付いて 120px 進んだ。", dragged);
    expect(await section.getByText("Chosen: none", { exact: true }).count()).toBe(1);

    const back = { image: "keyboard", parts: [root] };
    await caption(browser, component, "キーで移る前：先頭は隠れている。", back);
    await start.focus();
    await page.keyboard.press("Tab");
    const stopsAtTheRow = await container.evaluate((read) => read.matches(":focus"));
    if (stopsAtTheRow) await page.keyboard.press("Tab");
    await expect.poll(placed).toBeLessThan(10);
    expect(
      await container.evaluate((read) => read.querySelector("button")?.matches(":focus")),
    ).toBe(true);
    await stands();
    await caption(browser, component, "Tab の後：先頭が見える所まで戻った。", back);

    const both = { image: "both-controls", parts: [root, button("Both controls")] };
    await caption(browser, component, "押す前：先頭なので左の矢印は無い。", both);
    await button("Both controls").click();
    await expect.poll(() => isShown(start)).toBe(true);
    await stands();
    await caption(browser, component, "押した後：左の矢印がいつも出る。", both);

    const wide = { image: "wide-controls", parts: [start, end] };
    await caption(browser, component, "押す前：矢印の幅は 50px。", wide);
    await button("Wide controls").click();
    await expect.poll(() => end.evaluate((read) => getComputedStyle(read).width)).toBe("70px");
    await caption(browser, component, "押した後：矢印とぼかしの幅が 70px になった。", wide);

    const without = { image: "without-controls", parts: [root, button("Without controls")] };
    await caption(browser, component, "押す前：両端に矢印がある。", without);
    await button("Without controls").click();
    await expect.poll(() => end.count()).toBe(0);
    await caption(browser, component, "押した後：矢印とぼかしが消えた。", without);

    await button("Without dragging").click();
    await expect.poll(() => container.getAttribute("data-draggable")).toBe(null);
  });
});
