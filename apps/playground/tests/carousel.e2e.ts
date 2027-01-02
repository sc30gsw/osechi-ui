import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  carouselNames,
  carouselPlaces,
  carouselSectionId,
} from "#/src/sections/carousel-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/CarouselSection.tsx"));

const component = "Carousel";

describe("the Carousel section in a freshly hydrated page", () => {
  test("the controls and the indicators show other slides, and the page hears of each", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, carouselSectionId, component);
    const section = inSection(playwrightPage(hydrated), carouselSectionId);
    const photos = section.getByRole("region", { name: carouselNames.photos, exact: true });
    const passed = section.locator("output");

    const previous = photos.getByRole("button", { name: "Previous slide", exact: true });
    const next = photos.getByRole("button", { name: "Next slide", exact: true });
    const last = photos.getByRole("button", { name: "Go to slide 7", exact: true });
    await expect.poll(() => photos.getByRole("status").textContent()).toBe("Slide 1 of 7");
    expect(await previous.getAttribute("aria-disabled")).toBe("true");
    await settled(playwrightPage(hydrated));
    await caption(browser, component, "押す前：1 枚目。「前へ」は使えない。", {
      image: "press-next",
      parts: [photos, next],
    });

    await next.click();
    await expect.poll(() => photos.getByRole("status").textContent()).toBe("Slide 2 of 7");
    expect(await previous.getAttribute("aria-disabled")).toBe("false");
    expect(await passed.textContent()).toBe("1");
    await settled(playwrightPage(hydrated));
    await caption(browser, component, "押した後：「次へ」で 2 枚目になった。", {
      image: "press-next",
      parts: [photos, next],
    });

    await settled(playwrightPage(hydrated));
    await caption(browser, component, "最後の点を押す前：2 枚目が見えている。", {
      image: "press-a-dot",
      parts: [photos, last],
    });
    await last.click();
    await expect.poll(() => photos.getByRole("status").textContent()).toBe("Slide 7 of 7");
    expect(await passed.textContent()).toBe("6");
    await settled(playwrightPage(hydrated));
    await caption(browser, component, "最後の点を押した後：最後の 1 枚になった。", {
      image: "press-a-dot",
      parts: [photos, last],
    });
  });

  test("an arrow key pressed on a link in a slide shows the next slide and moves focus to it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, carouselSectionId, component);
    const page = playwrightPage(hydrated);
    const photos = inSection(page, carouselSectionId).getByRole("region", {
      name: carouselNames.photos,
      exact: true,
    });
    await expect.poll(() => photos.getByRole("status").textContent()).toBe("Slide 1 of 7");

    await photos.getByRole("link").focus();
    await settled(playwrightPage(hydrated));
    await caption(browser, component, "→ を押す前：1 枚目の中のリンクにフォーカスがある。", {
      image: "press-an-arrow-key",
      parts: [photos],
    });
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => photos.getByRole("status").textContent()).toBe("Slide 2 of 7");
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.textContent))
      .toBe(carouselPlaces[0]);
    await settled(playwrightPage(hydrated));
    await caption(browser, component, "→ を押した後：2 枚目が見え、フォーカスも移った。", {
      image: "press-an-arrow-key",
      parts: [photos],
    });
  });

  test("a carousel that loops goes from the first slide to the last", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, carouselSectionId, component);
    const round = inSection(playwrightPage(hydrated), carouselSectionId).getByRole("region", {
      name: carouselNames.round,
      exact: true,
    });
    const previous = round.getByRole("button", { name: "Previous slide", exact: true });
    await expect.poll(() => round.getByRole("status").textContent()).toBe("Slide 1 of 6");
    await settled(playwrightPage(hydrated));
    await caption(browser, component, "押す前：輪になったカルーセルの 1 枚目。", {
      image: "go-round",
      parts: [round, previous],
    });

    await previous.click();
    await expect.poll(() => round.getByRole("status").textContent()).toBe("Slide 6 of 6");
    await settled(playwrightPage(hydrated));
    await caption(browser, component, "押した後：「前へ」で最後の 1 枚になった。", {
      image: "go-round",
      parts: [round, previous],
    });
  });

  test("a carousel read from right to left puts Next on the left and moves its slides by three", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, carouselSectionId, component);
    const mirrored = inSection(playwrightPage(hydrated), carouselSectionId).getByRole("region", {
      name: carouselNames.rightToLeft,
      exact: true,
    });
    const next = mirrored.getByRole("button", { name: "Next slide", exact: true });
    const previous = mirrored.getByRole("button", { name: "Previous slide", exact: true });
    await expect.poll(() => mirrored.getByRole("status").textContent()).toBe("Slide 1 of 2");
    const leftOf = async (control: typeof next) => (await control.boundingBox())?.x ?? Number.NaN;
    await settled(playwrightPage(hydrated));
    await caption(browser, component, "押す前：右から左へ読む。「次へ」は左にある。", {
      image: "right-to-left",
      parts: [mirrored, next],
    });
    expect(await leftOf(next)).toBeLessThan(await leftOf(previous));

    const turnOf = (control: typeof next) =>
      control.evaluate((button) =>
        getComputedStyle(button).getPropertyValue("--carousel-chevron-turn"),
      );
    expect([await turnOf(previous), await turnOf(next)]).toEqual(["-90deg", "90deg"]);

    await next.click();
    await expect.poll(() => mirrored.getByRole("status").textContent()).toBe("Slide 2 of 2");
    await settled(playwrightPage(hydrated));
    await caption(browser, component, "押した後：「次へ」で最後の 3 枚になった。", {
      image: "right-to-left",
      parts: [mirrored, next],
    });
  });

  test("a carousel that moves by itself waits under the mouse, and its control stops and starts it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, carouselSectionId, component);
    const page = playwrightPage(hydrated);
    const photos = inSection(page, carouselSectionId).getByRole("region", {
      name: carouselNames.byThemselves,
      exact: true,
    });
    const shown = () => photos.getByRole("status").textContent();
    await photos.scrollIntoViewIfNeeded();
    await caption(browser, component, "スライドが自分で進む。");
    const first = await shown();
    await expect.poll(shown).not.toBe(first);

    const stop = photos.getByRole("button", { name: "Stop automatic slide show", exact: true });
    const start = photos.getByRole("button", { name: "Start automatic slide show", exact: true });
    await stop.hover();
    const held = await shown();
    await caption(browser, component, "マウスを置いている間は止まる。");
    await page.waitForTimeout(2000);
    expect(await shown()).toBe(held);

    await settled(playwrightPage(hydrated));
    await caption(browser, component, "停止ボタンを押す前：マウスを置いている。", {
      image: "stop-and-start",
      parts: [photos, stop],
    });
    await stop.click();
    await page.mouse.move(0, 0);
    await settled(playwrightPage(hydrated));
    await caption(browser, component, "停止ボタンを押した後：マウスを離しても止まっている。", {
      image: "stop-and-start",
      parts: [photos, start],
    });
    await page.waitForTimeout(2000);
    expect(await shown()).toBe(held);

    await start.click();
    await page.mouse.move(0, 0);
    await caption(browser, component, "もう一度押した後：また自分で進む。");
    await expect.poll(shown).not.toBe(held);
  });

  test("a press on a touch screen darkens the control while it lasts", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, carouselSectionId, component);
    const page = playwrightPage(hydrated);
    if (browser.name === "chromium") {
      const session = await page.context().newCDPSession(page);
      await session.send("Emulation.setDeviceMetricsOverride", {
        ...(await page.evaluate(() => ({ width: innerWidth, height: innerHeight }))),
        deviceScaleFactor: 1,
        mobile: true,
      });
      await session.send("Emulation.setTouchEmulationEnabled", { enabled: true });
      expect(await page.evaluate(() => matchMedia("(hover: none)").matches)).toBe(true);
    }
    const next = inSection(page, carouselSectionId)
      .getByRole("region", { name: carouselNames.photos, exact: true })
      .getByRole("button", { name: "Next slide", exact: true });
    const background = () => next.evaluate((button) => getComputedStyle(button).backgroundColor);
    await page.mouse.move(0, 0);
    const atRest = await background();
    await settled(playwrightPage(hydrated));
    await caption(browser, component, "押す前：「次へ」は白い。", {
      image: "press-on-a-touch-screen",
      parts: [next],
    });
    await next.hover();
    await page.mouse.down();
    await expect.poll(background).not.toBe(atRest);
    await settled(playwrightPage(hydrated));
    await caption(browser, component, "押している間：「次へ」が濃くなり、少し小さくなる。", {
      image: "press-on-a-touch-screen",
      parts: [next],
    });
    await page.mouse.up();
    await page.mouse.move(0, 0);
    await expect.poll(background).toBe(atRest);
  });
});
