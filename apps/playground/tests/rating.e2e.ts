import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { ratingNames, ratingSectionId, ratingTexts } from "#/src/sections/rating-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import type { Locator, Page } from "playwright";

const test = base.extend(showsOnly("../src/sections/RatingSection.tsx"));

const component = "Rating";
const clientScript = "**/assets/**/*.js";

function partsOf(page: Page) {
  const section = inSection(page, ratingSectionId);
  const group = (name: string) => section.getByRole("radiogroup", { name, exact: true });
  const radio = (name: string, rating: string) =>
    group(name).getByRole("radio", { name: rating, exact: true });
  return {
    section,
    group,
    radio,
    filled: (name: string) => () => group(name).locator("svg[data-filled]").count(),
    said: (name: string) => () => section.getByRole("status", { name, exact: true }).textContent(),
    button: (name: string) => section.getByRole("button", { name, exact: true }),
  };
}

async function atRest(rating: Locator) {
  await rating.evaluate((node) =>
    Promise.all(node.getAnimations({ subtree: true }).map(({ finished }) => finished)),
  );
}

describe("the ratings of the playground", () => {
  test("a mouse shows the stars up to it, a press rates, and a press on the same star clears", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, ratingSectionId, component);
    const { group, radio, filled, said } = partsOf(playwrightPage(hydrated));
    const { tea } = ratingNames;
    expect(await filled(tea)()).toBe(2);
    const still = { image: "mouse-and-press", parts: [group(tea)] };
    await caption(browser, component, "マウスを乗せる前：値の星が 2 つ見える。", still);

    await radio(tea, "4").hover();
    await expect.poll(filled(tea)).toBe(4);
    await expect.poll(said(ratingTexts.hovered)).toBe("4");
    expect(await said(ratingTexts.asked)()).toBe("0");
    await atRest(group(tea));
    await caption(browser, component, "4 つ目の星に乗せた時：4 つ光る。値はまだ 2。", still);

    await radio(tea, "4").click();
    await expect.poll(said(ratingTexts.asked)).toBe("4");
    await atRest(group(tea));
    await caption(browser, component, "4 つ目を押した後：値は 4。", still);
    await radio(tea, "4").click();
    await expect.poll(said(ratingTexts.asked)).toBe("0");
    await expect.poll(filled(tea)).toBe(0);
    await atRest(group(tea));
    await caption(browser, component, "同じ星をもう一度押した後：allowClear で空になった。", still);
  });

  test("the arrow keys show the next half star, and Space asks for it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, ratingSectionId, component);
    const page = playwrightPage(hydrated);
    const { group, radio, filled } = partsOf(page);
    const { service } = ratingNames;
    await radio(service, "2.5").focus();
    const still = { image: "arrow-keys", parts: [group(service)] };
    await caption(browser, component, "矢印キーの前：2.5。", still);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect.poll(filled(service)).toBe(4);
    await expect.poll(() => radio(service, "2.5").isChecked()).toBe(true);
    await atRest(group(service));
    await caption(
      browser,
      component,
      "矢印キーを 2 回押した時：3.5 が見える。値はまだ 2.5。",
      still,
    );
    await page.keyboard.press("Space");
    await expect.poll(() => radio(service, "3.5").isChecked()).toBe(true);
    await atRest(group(service));
    await caption(browser, component, "Space の後：値が 3.5 になった。", still);
  });

  test("own symbols, an average that only shows, and a form that sends the rating and takes it back", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, ratingSectionId, component);
    const { section, group, radio, filled, said, button } = partsOf(playwrightPage(hydrated));
    const { mood, average, locked, review } = ratingNames;
    expect(await group(mood).textContent()).toBe("⚪⚪⚪🙂⚪");
    await section.getByRole("img", { name: `${average}: 3.7`, exact: true }).waitFor();
    expect(await radio(locked, "4").isDisabled()).toBe(true);

    await radio(review, "5").click();
    await button(ratingTexts.send).click();
    await expect.poll(said(ratingTexts.sent)).toBe("5");
    const still = { image: "form-reset", parts: [group(review)] };
    await caption(browser, component, "リセットの前：フォームは 5 を送った。", still);
    await button(ratingTexts.back).click();
    await expect.poll(filled(review)).toBe(1);
    await atRest(group(review));
    await caption(browser, component, "リセットの後：最初の評価 1 に戻った。", still);
  });

  test("a star pressed before the page's script runs is kept, and the stars show it", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const { group, radio, filled } = partsOf(page);
    const { review } = ratingNames;
    const released = Promise.withResolvers<void>();
    await page.route(clientScript, async (route) => {
      await released.promise;
      await route.continue();
    });
    await page.reload({ waitUntil: "commit" });
    await radio(review, "5").check();
    await focusOn(browser, ratingSectionId, component);
    const still = { image: "before-the-script", parts: [group(review)] };
    await caption(browser, component, "スクリプトが動く前：5 を押した。星はまだ 1 つ。", still);
    released.resolve();
    await expect.poll(filled(review)).toBe(5);
    expect(await radio(review, "5").isChecked()).toBe(true);
    await atRest(group(review));
    await caption(browser, component, "動いた後：押した 5 が残り、星も 5 つになった。", still);
    await page.unroute(clientScript);
  });
});
