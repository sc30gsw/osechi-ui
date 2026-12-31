import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  segmentedControlNames as names,
  segmentedControlSectionId,
  segmentedControlTexts as texts,
} from "#/src/sections/segmented-control-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import type { Page } from "playwright";

const test = base.extend(showsOnly("../src/sections/SegmentedControlSection.tsx"));

const component = "SegmentedControl";
const clientScript = "**/assets/**/*.js";

function partsOf(page: Page) {
  const section = inSection(page, segmentedControlSectionId);
  const group = (name: string) => section.getByRole("radiogroup", { name, exact: true });
  const markIsOver = (name: string, segment: string) => () =>
    group(name).evaluate((root, text) => {
      const label = [...root.querySelectorAll("label")].find((each) => each.textContent === text);
      const mark = root.querySelector(".osechi-SegmentedControl-indicator");
      if (label === undefined || mark === null) return false;
      const [over, under] = [mark.getBoundingClientRect(), label.getBoundingClientRect()];
      return Math.abs(over.left - under.left) < 1 && Math.abs(over.width - under.width) < 1;
    }, segment);
  return {
    group,
    segment: (name: string, text: string) => group(name).getByText(text, { exact: true }),
    radio: (name: string, text: string) =>
      group(name).getByRole("radio", { name: text, exact: true }),
    markIsOver,
    said: (name: string) => () => section.getByRole("status", { name, exact: true }).textContent(),
    button: (name: string) => section.getByRole("button", { name, exact: true }),
  };
}

describe("the segmented controls of the playground", () => {
  test("a press slides the mark to its segment, and one the app does not take leaves it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, segmentedControlSectionId, component);
    const { group, segment, radio, markIsOver, said } = partsOf(playwrightPage(hydrated));
    const { view } = names;
    const still = { image: "press", parts: [group(view)] };
    await expect.poll(markIsOver(view, "Day")).toBe(true);
    await caption(browser, component, "押す前：Day が選ばれている。", still);

    await segment(view, "Month").click();
    await expect.poll(markIsOver(view, "Month")).toBe(true);
    expect(await said(texts.asked)()).toBe("Month");
    await caption(browser, component, "Month を押した後：印が Month へ滑った。", still);

    await segment(view, "Year").click();
    await expect.poll(said(texts.asked)).toBe("Year");
    await expect.poll(() => radio(view, "Month").isChecked()).toBe(true);
    await expect.poll(markIsOver(view, "Month")).toBe(true);
    await caption(
      browser,
      component,
      "Year を押した後：アプリが受け取らないので Month のまま。",
      still,
    );
  });

  test("an arrow key passes over a disabled segment", async ({ browser, hydrated }) => {
    await focusOn(browser, segmentedControlSectionId, component);
    const page = playwrightPage(hydrated);
    const { group, radio, markIsOver } = partsOf(page);
    const { guests } = names;
    await radio(guests, "1").focus();
    const still = { image: "arrow-keys", parts: [group(guests)] };
    await caption(browser, component, "矢印キーの前：1 が選ばれている。2 は無効。", still);
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => radio(guests, "3").isChecked()).toBe(true);
    await expect.poll(markIsOver(guests, "3")).toBe(true);
    await caption(browser, component, "→ キーの後：無効な 2 を飛ばして 3 になった。", still);
  });

  test("a press on a segment that is half out of sight brings the whole of it into view", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, segmentedControlSectionId, component);
    const page = playwrightPage(hydrated);
    const { group, segment, radio, markIsOver } = partsOf(page);
    const { season } = names;
    const still = { image: "narrow", parts: [group(season)] };
    await caption(browser, component, "狭い幅：右の区切りは隠れている。", still);
    await segment(season, "Summer").click({ position: { x: 4, y: 8 } });
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => radio(season, "Winter").isChecked()).toBe(true);
    await expect.poll(markIsOver(season, "Winter")).toBe(true);
    await expect
      .poll(() => group(season).evaluate((root) => root.scrollLeft + root.clientWidth))
      .toBeGreaterThan(await group(season).evaluate((root) => root.scrollWidth - 8));
    await caption(browser, component, "矢印キーの後：隠れていた Winter が全部見える。", still);
  });

  test("a control that can only be read and a disabled one keep their value", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, segmentedControlSectionId, component);
    const { group, segment, radio } = partsOf(playwrightPage(hydrated));
    const { held, locked } = names;
    const still = { image: "read-only-and-disabled", parts: [group(held), group(locked)] };
    await caption(browser, component, "押す前：上は readOnly、下は disabled。", still);
    await segment(held, "Small").click();
    await segment(locked, "Top floor").click({ force: true });
    await expect.poll(() => radio(held, "Large").isChecked()).toBe(true);
    expect(await radio(locked, "Ground floor").isChecked()).toBe(true);
    await caption(browser, component, "両方の右側を押した後：どちらも変わらない。", still);
  });

  test("a form sends the segment, and its reset brings back the first one", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, segmentedControlSectionId, component);
    const { group, segment, markIsOver, said, button } = partsOf(playwrightPage(hydrated));
    const { room } = names;
    await segment(room, "Twin").click();
    await button(texts.send).click();
    await expect.poll(said(texts.sent)).toBe("Twin");
    await expect.poll(markIsOver(room, "Twin")).toBe(true);
    const still = { image: "form-reset", parts: [group(room)] };
    await caption(browser, component, "リセットの前：フォームは Twin を送った。", still);
    await button(texts.back).click();
    await expect.poll(markIsOver(room, "Double")).toBe(true);
    await caption(browser, component, "リセットの後：最初の Double に戻った。", still);
  });

  test("a segment pressed before the page's script runs is kept, and one that the app or readOnly holds goes back", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const { group, segment, radio, markIsOver } = partsOf(page);
    const { room, view, held } = names;
    const released = Promise.withResolvers<void>();
    await page.route(clientScript, async (route) => {
      await released.promise;
      await route.continue();
    });
    await page.reload({ waitUntil: "commit" });
    await segment(room, "Single").click();
    await segment(view, "Week").click();
    await segment(held, "Small").click();
    await focusOn(browser, segmentedControlSectionId, component);
    const still = { image: "before-the-script", parts: [group(room)] };
    await caption(
      browser,
      component,
      "スクリプトが動く前：Single を押した。印はまだ Double にある。",
      still,
    );
    released.resolve();
    await expect.poll(markIsOver(room, "Single")).toBe(true);
    expect(await radio(room, "Single").isChecked()).toBe(true);
    await expect.poll(() => radio(view, "Day").isChecked()).toBe(true);
    await expect.poll(() => radio(held, "Large").isChecked()).toBe(true);
    await caption(browser, component, "動いた後：Single が残り、印も移った。", still);
    await page.unroute(clientScript);
  });
});
