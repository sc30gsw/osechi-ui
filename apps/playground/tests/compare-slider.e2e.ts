import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "CompareSlider";
const test = base.extend(showsOnly("../src/sections/CompareSliderSection.tsx"));

describe("the same hills in spring and in autumn", () => {
  test("moves its divider by a drag, by keys and by hover, and follows its settings", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "compare-slider", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "compare-slider");
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const root = section.locator('[class*="CompareSlider-root"]').first();
    const handle = section.getByRole("slider", { name: "Compare spring and autumn", exact: true });
    const now = async () => Math.round(Number(await handle.getAttribute("aria-valuenow")));
    const stands = () =>
      expect
        .poll(() => section.evaluate((read) => read.ownerDocument.getAnimations().length))
        .toBe(0);
    const placeAt = async (x: number, y: number) => {
      const box = await root.boundingBox();
      if (box === null) throw new Error("the slider is not drawn");
      return [box.x + box.width * x, box.y + box.height * y] as const;
    };

    expect(await now()).toBe(50);

    const dragged = { image: "drag", parts: [handle] };
    await caption(browser, component, "引く前：境目は中央にある。", dragged);
    await page.mouse.move(...(await placeAt(0.5, 0.5)));
    await page.mouse.down();
    await page.mouse.move(...(await placeAt(0.8, 0.5)), { steps: 8 });
    await expect.poll(now).toBe(80);
    await page.mouse.up();
    await stands();
    await caption(browser, component, "右へ引いた後：境目が 80% へ動き、春が広く見える。", dragged);

    const keyed = { image: "keyboard", parts: [handle] };
    await caption(browser, component, "キーを押す前：境目は 80% にある。", keyed);
    await page.keyboard.press("ArrowLeft");
    await expect.poll(now).toBe(75);
    await page.keyboard.press("Home");
    await expect.poll(now).toBe(0);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect.poll(now).toBe(10);
    await caption(browser, component, "Home と右矢印 2 回の後：境目が 10% へ動いた。", keyed);

    const hovered = { image: "hover", parts: [handle, button("Follows the mouse")] };
    await caption(browser, component, "設定を入れる前：マウスが通っても動かない。", hovered);
    await button("Follows the mouse").click();
    await page.mouse.move(...(await placeAt(0.4, 0.5)), { steps: 8 });
    await expect.poll(now).toBe(40);
    await caption(browser, component, "設定を入れた後：押さずにマウスに付いて動いた。", hovered);
    await button("Follows the mouse").click();

    const upright = { image: "vertical", parts: [root, button("Up and down")] };
    await caption(browser, component, "押す前：境目は左右に動く。", upright);
    await button("Up and down").click();
    await expect.poll(() => handle.getAttribute("aria-orientation")).toBe("vertical");
    await caption(browser, component, "押した後：境目が上下に動く形になった。", upright);

    const bare = { image: "without-a-handle", parts: [root, button("Without a handle")] };
    await caption(browser, component, "押す前：境目に丸いつまみがある。", bare);
    await button("Without a handle").click();
    await expect.poll(() => handle.getAttribute("data-hidden")).toBe("");
    await caption(browser, component, "押した後：つまみが消え、線だけになった。", bare);
    await button("Without a handle").click();

    const slow = { image: "transition", parts: [handle] };
    await button("Slides slowly").click();
    await caption(browser, component, "キーを押す前：境目は 40% にある。", slow);
    await handle.focus();
    await page.keyboard.press("ArrowDown");
    await expect.poll(now).toBe(65);
    await stands();
    await caption(browser, component, "下矢印の後：0.4 秒かけて 65% へ滑った。", slow);

    const still = { image: "disabled", parts: [root, button("Disabled")] };
    await caption(browser, component, "押す前：つまみははっきり見える。", still);
    await button("Disabled").click();
    await expect.poll(() => handle.getAttribute("aria-disabled")).toBe("true");
    await caption(browser, component, "押した後：つまみが薄くなり、動かなくなった。", still);
  });
});
