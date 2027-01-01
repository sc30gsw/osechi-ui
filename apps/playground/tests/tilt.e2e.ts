import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "Tilt";
const test = base.extend(showsOnly("../src/sections/TiltSection.tsx"));

describe("a card that turns towards the pointer", () => {
  test("turns, lies flat again, and follows its settings", async ({ browser, hydrated }) => {
    await focusOn(browser, "tilt", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "tilt");
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const press = (name: string) => button(name).click();
    const card = section.locator('[class*="Tilt-root"]');
    const x = () => card.evaluate((read) => getComputedStyle(read).getPropertyValue("--tilt-x"));
    const furthest = () =>
      card.evaluate((read) => getComputedStyle(read).getPropertyValue("--tilt-max-rotate"));
    const pointAt = async (across: number) => {
      const box = await card.boundingBox();
      if (box === null) throw new Error("the card is not drawn");
      await page.mouse.move(box.x + box.width * across, box.y + box.height / 2, { steps: 12 });
    };

    const stands = () =>
      expect
        .poll(() => section.evaluate((root) => root.ownerDocument.getAnimations().length))
        .toBe(0);

    expect(Number(await x())).toBe(0);

    const right = { image: "right-edge", parts: [card] };
    await caption(browser, component, "乗せる前：カードは平ら。", right);
    await pointAt(0.95);
    await expect.poll(async () => Number(await x())).toBeGreaterThan(0.8);
    await stands();
    await caption(browser, component, "乗せた後：マウスのある右の端へ傾いた。", right);

    const glare = section.locator('[class*="Tilt-glare"]');
    const light = () =>
      glare.evaluate((read) => new DOMMatrix(getComputedStyle(read, "::before").transform).e);
    await expect.poll(() => glare.count()).toBe(0);
    const lit = { image: "glare", parts: [card, button("Glare")] };
    await caption(browser, component, "押す前：カードは右へ傾いている。", lit);
    await press("Glare");
    await expect.poll(() => glare.count()).toBe(1);
    await expect.poll(async () => Number(await x())).toBe(0);
    await stands();
    await caption(
      browser,
      component,
      "押した後：マウスが離れたので平らに戻り、光る層が付いた。",
      lit,
    );

    const left = { image: "left-edge", parts: [card] };
    await caption(browser, component, "乗せる前：カードは平らで、光は真ん中にある。", left);
    await pointAt(0.05);
    await expect.poll(async () => Number(await x())).toBeLessThan(-0.8);
    await stands();
    expect(await light()).toBeLessThan(0);
    await caption(browser, component, "乗せた後：左へ傾き、光がマウスに付いてきた。", left);

    await press("Stays when left");
    await pointAt(0.95);
    await expect.poll(async () => Number(await x())).toBeGreaterThan(0.8);
    expect(Number(await furthest())).toBe(15);
    await stands();
    const further = { image: "turns-further", parts: [card, button("Turns further")] };
    await caption(
      browser,
      component,
      "押す前：マウスが離れても、傾いたまま残る設定にしてある。",
      further,
    );
    await press("Turns further");
    await expect.poll(async () => Number(await furthest())).toBe(30);
    await expect.poll(async () => Number(await x())).toBeGreaterThan(0.8);
    await stands();
    await caption(browser, component, "押した後：傾いたまま残り、傾きが大きくなった。", further);

    const afar = { image: "from-afar", parts: [card, button("Follows from afar")] };
    await caption(browser, component, "押す前：マウスが離れると、カードはその場で止まる。", afar);
    await press("Follows from afar");
    await page.mouse.move(1, 300, { steps: 12 });
    await expect.poll(async () => Number(await x())).toBeLessThan(-0.8);
    await stands();
    await caption(
      browser,
      component,
      "押した後：マウスが画面の左の端にあっても、その方へ傾いた。",
      afar,
    );
  });
});
