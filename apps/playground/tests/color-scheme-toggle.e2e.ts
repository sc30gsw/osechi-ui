import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator, Page } from "playwright";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import { playgroundColorSchemeKey } from "#/src/sections/color-scheme-setups.ts";
import {
  colorSchemeToggleName,
  type colorSchemeToggleToggles,
} from "#/src/sections/color-scheme-toggle-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { styleOf } from "#/tests/support/style-of.ts";

const test = base.extend(showsOnly("../src/sections/ColorSchemeToggleSection.tsx"));

const component = "ColorSchemeToggle";
const sectionId = "color-scheme-toggle";
const edgeAfterTheThirdSwitch = 0.38;

function holdTheCircleAt(share: number): boolean {
  const circle = document
    .getAnimations()
    .find(({ effect }) =>
      (effect as KeyframeEffect).getKeyframes().some((frame) => "clipPath" in frame),
    );
  if (circle === undefined) return false;
  circle.pause();
  circle.currentTime = Number(circle.effect?.getTiming().duration) * share;
  return true;
}

function letTheCircleGrow(): void {
  for (const animation of document.getAnimations()) {
    if (animation.playState === "paused") animation.play();
  }
}

async function middleOf(button: Locator): Promise<{ x: number; y: number }> {
  const box = await button.boundingBox();
  if (box === null) throw new Error("the button is not drawn.");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function onATouchScreen(page: Page, run: (touched: Page) => Promise<void>): Promise<void> {
  const context = await page
    .context()
    .browser()
    ?.newContext({ hasTouch: true, viewport: { width: 390, height: 844 }, colorScheme: "light" });
  if (context === undefined) throw new Error("the browser of this test is gone.");
  try {
    const touched = await context.newPage();
    const problems: string[] = [];
    touched.on("pageerror", ({ message }) => problems.push(message));
    touched.on("console", (said) => {
      if (["error", "warning"].includes(said.type())) problems.push(said.text());
    });
    await touched.goto(page.url());
    await touched.locator(`html[${hydratedMark}]`).waitFor({ state: "attached" });
    await run(touched);
    expect(problems).toEqual([]);
  } finally {
    await context.close();
  }
}

function partsOf(page: Page) {
  const section = inSection(page, sectionId);
  const button = section.getByRole("button", { name: colorSchemeToggleName, exact: true });
  const isStill = () => page.evaluate(() => (document.activeViewTransition ?? null) === null);
  const toggle = (name: (typeof colorSchemeToggleToggles)[number]) =>
    section.getByRole("button", { name, exact: true });
  return {
    button,
    isStill,
    besideTheEdge: toggle("Own icons"),
    flip: (name: (typeof colorSchemeToggleToggles)[number]) => toggle(name).click(),
    isDark: async () => (await button.getAttribute("aria-pressed")) === "true",
    saved: () => page.evaluate((key) => localStorage.getItem(key), playgroundColorSchemeKey),
    holdCircle: (share: number) =>
      expect.poll(() => page.evaluate(holdTheCircleAt, share), { intervals: [10] }).toBe(true),
    letGo: async () => {
      await page.evaluate(letTheCircleGrow);
      await expect.poll(isStill).toBe(true);
    },
    clickWhereTheButtonIs: async () => {
      const { x, y } = await middleOf(button);
      await page.mouse.click(x, y);
    },
    tapWhereTheButtonIs: async () => {
      const { x, y } = await middleOf(button);
      await page.touchscreen.tap(x, y);
    },
  };
}

describe("the button that turns the dark scheme on and off", () => {
  test("a press spreads the dark scheme as a circle from the button, and the scheme is stored", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const { button, besideTheEdge, isDark, saved, holdCircle, letGo } = partsOf(
      playwrightPage(hydrated),
    );
    const still = { image: "circle", parts: [button, besideTheEdge] };

    expect(await isDark()).toBe(false);
    await caption(browser, component, "押す前：明るい配色。太陽の印。", still);
    await button.click();
    await holdCircle(edgeAfterTheThirdSwitch);
    await caption(browser, component, "広がる途中：暗い配色が円で広がる。", still);
    await letGo();
    await expect.poll(isDark).toBe(true);
    expect(await saved()).toBe("dark");
    await caption(browser, component, "広がった後：全体が暗い配色。月の印。", still);
  });

  test("a click or a tap on the button while the circle grows counts, and the page ends in the scheme of the last press", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const { button, besideTheEdge, isDark, isStill, saved, holdCircle, clickWhereTheButtonIs } =
      partsOf(playwrightPage(hydrated));
    const still = { image: "press-again", parts: [button, besideTheEdge] };

    await button.click();
    await holdCircle(edgeAfterTheThirdSwitch);
    await caption(browser, component, "もう一度押す前：暗い配色が広がる途中。", still);
    await clickWhereTheButtonIs();
    await expect.poll(isDark).toBe(false);
    await expect.poll(isStill).toBe(true);
    expect(await saved()).toBe("light");
    await caption(browser, component, "途中で押した後：明るい配色に戻った。", still);

    for (let press = 0; press < 10; press += 1) await clickWhereTheButtonIs();
    await expect.poll(isStill).toBe(true);
    expect([await isDark(), await saved()]).toEqual([false, "light"]);

    await onATouchScreen(playwrightPage(hydrated), async (page) => {
      const touched = partsOf(page);
      await touched.button.scrollIntoViewIfNeeded();
      await touched.tapWhereTheButtonIs();
      await touched.holdCircle(edgeAfterTheThirdSwitch);
      expect(await touched.isDark()).toBe(true);
      await touched.tapWhereTheButtonIs();
      await expect.poll(touched.isDark).toBe(false);
      await expect.poll(touched.isStill).toBe(true);
      expect(await touched.saved()).toBe("light");
    });
  });

  test("each setting of the button, off and then on", async ({ browser, hydrated }) => {
    await focusOn(browser, sectionId, component);
    const { button, flip, isDark, isStill, holdCircle, letGo } = partsOf(playwrightPage(hydrated));
    const shownIcon = () => button.innerText();
    const atOnce = { image: "at-once", parts: [button] };
    const icons = { image: "own-icons", parts: [button] };
    const surface = { image: "grey-surface", parts: [button] };
    const off = { image: "turned-off", parts: [button] };

    await flip("Change at once");
    await caption(browser, component, "animated が false。押す前：明るい配色。", atOnce);
    await button.click();
    expect(await isStill()).toBe(true);
    await expect.poll(isDark).toBe(true);
    await caption(browser, component, "押した直後：円は出ず、すぐ暗くなる。", atOnce);
    await button.click();
    await expect.poll(isDark).toBe(false);
    await flip("Change at once");

    await flip("Grow slowly");
    await button.click();
    await holdCircle(0.3);
    await caption(browser, component, "transitionDuration が 2000：円は 2 秒かけて広がる。");
    await letGo();
    await button.click();
    await expect.poll(isStill).toBe(true);
    await flip("Grow slowly");

    expect(await shownIcon()).toBe("");
    await caption(browser, component, "アイコンを渡す前：太陽の印。", icons);
    await flip("Own icons");
    await expect.poll(shownIcon).toBe("☀");
    await caption(browser, component, "lightIcon を渡した後：渡した印が出る。", icons);
    await flip("Own icons");

    const plain = await styleOf(button, "background-color");
    await caption(browser, component, "variant を変える前：青い面。", surface);
    await flip("Grey surface");
    await expect.poll(() => styleOf(button, "background-color")).not.toBe(plain);
    await caption(browser, component, "variant が default：灰色の面。", surface);
    await flip("Grey surface");

    const looks = { image: "looks", parts: [button] };
    const width = async () => (await button.boundingBox())?.width ?? 0;
    const small = await width();
    await caption(browser, component, "大きさ・角・色を変える前。", looks);
    await flip("Large, square and red");
    await expect.poll(width).toBeGreaterThan(small);
    expect(await styleOf(button, "background-color")).not.toBe(plain);
    await caption(browser, component, "size・radius・color を変えた後。", looks);
    await flip("Large, square and red");
    await flip("From indigo to cyan");
    await expect.poll(() => styleOf(button, "background-image")).toContain("linear-gradient");
    await caption(browser, component, "variant が gradient：2 色の面。", looks);
    await flip("From indigo to cyan");

    await flip("Show a loader");
    await expect.poll(() => button.getAttribute("data-loading")).not.toBe(null);
    await caption(browser, component, "loading：点が動き、押せない。", looks);
    await flip("Show a loader");

    await caption(browser, component, "disabled を付ける前：押せる。", off);
    await flip("Turn the button off");
    await expect.poll(() => button.isDisabled()).toBe(true);
    await caption(browser, component, "disabled を付けた後：薄くなり、押せない。", off);
  });
});
