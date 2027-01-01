import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { colorSliderNames, colorSlidersSectionId } from "#/src/sections/color-sliders-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const test = base.extend(showsOnly("../src/sections/ColorSlidersSection.tsx"));

const component = "HueSlider / AlphaSlider";

const partsOf = (page: ReturnType<typeof playwrightPage>) => {
  const section = inSection(page, colorSlidersSectionId);
  const slider = (name: string) => section.getByRole("slider", { name, exact: true });
  const hue = slider(colorSliderNames.hue);
  const opacity = slider(colorSliderNames.opacity);
  const swatch = section.getByRole("img", { name: "Ink", exact: true });
  return {
    hue,
    opacity,
    swatch,
    keys: page.keyboard,
    mouse: page.mouse,
    toggle: (name: string) => section.getByRole("button", { name, exact: true }),
    told: () =>
      section.getByRole("status", { name: colorSliderNames.told, exact: true }).textContent(),
    ink: () =>
      swatch.evaluate((root) =>
        [...root.children]
          .map((layer) => getComputedStyle(layer).backgroundColor)
          .find((color) => color !== "rgba(0, 0, 0, 0)"),
      ),
    readOf: (one: typeof hue) => () => one.getAttribute("aria-valuetext"),
    placeOn: async (one: typeof hue, share: number) => {
      const box = await one.boundingBox();
      if (box === null) throw new Error("The slider is not shown.");
      return { x: box.x + box.width * share, y: box.y + box.height / 2 };
    },
  };
};

describe("the colour sliders on a freshly hydrated page", () => {
  test("a drag on each slider changes the colour, and tells the app once at the release", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, colorSlidersSectionId, component);
    const { hue, ink, mouse, opacity, placeOn, readOf, swatch, told } = partsOf(
      playwrightPage(hydrated),
    );
    const ofHue = { image: "drag-hue", parts: [hue, swatch] };
    const ofOpacity = { image: "drag-opacity", parts: [opacity, swatch] };

    await caption(browser, component, "ドラッグの前：色相は 180° で、見本は水色。", ofHue);
    const from = await placeOn(hue, 0.5);
    const to = await placeOn(hue, 1 / 3);
    await mouse.move(from.x, from.y);
    await mouse.down();
    await mouse.move(to.x, to.y, { steps: 8 });
    await expect.poll(readOf(hue)).toBe("120°");
    expect(await told()).toBe("Dragging");
    await mouse.up();
    await expect.poll(told).toBe("Hue: 120°");
    expect(await ink()).toBe("rgba(0, 255, 0, 0.6)");
    await caption(browser, component, "ドラッグの後：色相は 120° で、見本は緑になった。", ofHue);

    await caption(browser, component, "ドラッグの前：不透明度は 60%。", ofOpacity);
    const start = await placeOn(opacity, 0.6);
    const clear = await placeOn(opacity, 0.2);
    await mouse.move(start.x, start.y);
    await mouse.down();
    await mouse.move(clear.x, clear.y, { steps: 8 });
    await mouse.up();
    await expect.poll(readOf(opacity)).toBe("20%");
    await expect.poll(told).toBe("Opacity: 0.2");
    expect(await ink()).toBe("rgba(0, 255, 0, 0.2)");
    await caption(browser, component, "ドラッグの後：20% になり、見本の下地が透けた。", ofOpacity);
  });

  test("the keys move the thumb by a twentieth and to either end", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, colorSlidersSectionId, component);
    const { hue, keys, opacity, readOf, swatch } = partsOf(playwrightPage(hydrated));
    const ofHue = { image: "keys-hue", parts: [hue, swatch] };
    const ofOpacity = { image: "keys-opacity", parts: [opacity, swatch] };

    await hue.focus();
    await caption(browser, component, "押す前：色相は 180°。", ofHue);
    await keys.press("ArrowRight");
    await expect.poll(readOf(hue)).toBe("198°");
    await caption(browser, component, "→ を押した後：18° 進んで 198°。", ofHue);
    await keys.press("End");
    await expect.poll(readOf(hue)).toBe("360°");
    await caption(browser, component, "End を押した後：右の端の 360°。", ofHue);

    await opacity.focus();
    await caption(browser, component, "押す前：不透明度は 60%。", ofOpacity);
    await keys.press("ArrowLeft");
    await expect.poll(readOf(opacity)).toBe("55%");
    await caption(browser, component, "← を押した後：5% 戻って 55%。", ofOpacity);
    await keys.press("Home");
    await expect.poll(readOf(opacity)).toBe("0%");
    await caption(browser, component, "Home を押した後：左の端の 0%。", ofOpacity);
  });

  test("the thin look keeps both values, and a drag moves the thumb", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, colorSlidersSectionId, component);
    const { hue, mouse, opacity, placeOn, readOf, toggle } = partsOf(playwrightPage(hydrated));
    const look = { image: "look", parts: [hue, opacity] };

    await caption(browser, component, "切り替える前：つまみは線の中に収まる。", look);
    await toggle(colorSliderNames.thin).click();
    await expect.poll(async () => (await sizeOf(hue)).height).toBe(18);
    expect([await readOf(hue)(), await readOf(opacity)()]).toEqual(["180°", "60%"]);
    await caption(browser, component, "切り替えた後：つまみが線の上下にはみ出る。値は同じ。", look);

    const from = await placeOn(hue, 0.5);
    const to = await placeOn(hue, 1);
    await mouse.move(from.x, from.y);
    await mouse.down();
    await mouse.move(to.x, to.y, { steps: 8 });
    await mouse.up();
    await expect.poll(readOf(hue)).toBe("360°");
    await caption(
      browser,
      component,
      "右の端まで引いた後：つまみは線の端で止まり、色相は 360°。不透明度のつまみも赤になる。",
      look,
    );
  });

  test("the settings make it larger, leave the value to the app, and take it out of the tab order", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, colorSlidersSectionId, component);
    const { hue, keys, opacity, readOf, toggle, told } = partsOf(playwrightPage(hydrated));
    const heightOf = async () => (await sizeOf(hue)).height;
    const of = (image: string, name: string) => ({ image, parts: [hue, opacity, toggle(name)] });

    const { held, large, skipped } = colorSliderNames;
    await caption(browser, component, "size を変える前：つまみは 16px。", of("size", large));
    expect(await heightOf()).toBe(20);
    await toggle(large).click();
    expect(await heightOf()).toBe(26);
    await caption(browser, component, "size を xl にした後：つまみは 22px。", of("size", large));
    await toggle(large).click();

    await toggle(held).click();
    await hue.focus();
    await caption(browser, component, "押す前：アプリは新しい値を受け取らない。", of("held", held));
    await keys.press("End");
    await expect.poll(told).toBe("Hue: 360°");
    expect(await readOf(hue)()).toBe("180°");
    await caption(
      browser,
      component,
      "End を押した後：知らせは届くが、つまみは 180° のまま。",
      of("held", held),
    );
    await toggle(held).click();

    await caption(
      browser,
      component,
      "focusable を外す前：Tab で止まる。",
      of("focusable", skipped),
    );
    expect([await hue.getAttribute("tabindex"), await opacity.getAttribute("tabindex")]).toEqual([
      "0",
      "0",
    ]);
    await toggle(skipped).click();
    expect([await hue.getAttribute("tabindex"), await opacity.getAttribute("tabindex")]).toEqual([
      "-1",
      "-1",
    ]);
    await caption(
      browser,
      component,
      "focusable を外した後：Tab は二つとも飛ばす。",
      of("focusable", skipped),
    );
  });
});
