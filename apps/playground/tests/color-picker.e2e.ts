import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { colorPickerNames, colorPickerSectionId } from "#/src/sections/color-picker-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const test = base.extend(showsOnly("../src/sections/ColorPickerSection.tsx"));

const component = "ColorPicker";

const partsOf = (page: ReturnType<typeof playwrightPage>) => {
  const section = inSection(page, colorPickerSectionId);
  const slider = (name: string) => section.getByRole("slider", { name, exact: true });
  const output = section.getByRole("status", { name: colorPickerNames.told, exact: true });
  const area = slider(colorPickerNames.area);
  return {
    area,
    hue: slider(colorPickerNames.hue),
    opacity: slider(colorPickerNames.opacity),
    output,
    keys: page.keyboard,
    mouse: page.mouse,
    button: (name: string) => section.getByRole("button", { name, exact: true }),
    told: () => output.textContent(),
    placeOn: async (x: number, y: number) => {
      const box = await area.boundingBox();
      if (box === null) throw new Error("The area is not shown.");
      return { x: box.x + box.width * x, y: box.y + box.height * y };
    },
  };
};

describe("the colour picker on a freshly hydrated page", () => {
  test("a drag in the area changes the colour, and tells the app once at the release", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, colorPickerSectionId, component);
    const { area, mouse, output, placeOn, told } = partsOf(playwrightPage(hydrated));
    const of = { image: "drag-area", parts: [area, output] };

    await caption(browser, component, "ドラッグの前：右上の赤。", of);
    const from = await placeOn(0.99, 0.01);
    const to = await placeOn(0.5, 0.5);
    await mouse.move(from.x, from.y);
    await mouse.down();
    await mouse.move(to.x, to.y, { steps: 8 });
    await expect.poll(() => area.getAttribute("aria-valuenow")).toBe("50");
    await expect.poll(told).toMatch(/^rgba\(.*\) \/ $/);
    await mouse.up();
    await expect.poll(told).toMatch(/^(rgba\(.*\)) \/ \1$/);
    await caption(browser, component, "ドラッグの後：くすんだ赤になり、アプリにも届いた。", of);
  });

  test("the keys move the area, the hue and the opacity", async ({ browser, hydrated }) => {
    await focusOn(browser, colorPickerSectionId, component);
    const { area, hue, keys, opacity, output, told } = partsOf(playwrightPage(hydrated));
    const of = { image: "keys", parts: [area, hue, opacity, output] };

    await area.focus();
    await caption(browser, component, "押す前：不透明な赤。", of);
    await keys.press("ArrowDown");
    await expect.poll(told).toBe("rgba(242, 0, 0, 1) / rgba(242, 0, 0, 1)");
    await caption(browser, component, "面で ↓ を押した後：明るさが 5 下がった。", of);
    await hue.focus();
    await keys.press("ArrowRight");
    await expect.poll(told).toBe("rgba(242, 73, 0, 1) / rgba(242, 73, 0, 1)");
    await opacity.focus();
    await keys.press("Home");
    await expect.poll(told).toBe("rgba(242, 73, 0, 0) / rgba(242, 73, 0, 0)");
    await caption(
      browser,
      component,
      "色相で →、不透明度で Home を押した後：橙になり、すっかり透けた。",
      of,
    );
  });

  test("a press of a swatch chooses its colour", async ({ browser, hydrated }) => {
    await focusOn(browser, colorPickerSectionId, component);
    const { area, button, output, told } = partsOf(playwrightPage(hydrated));
    const green = button("#2f9e44");
    const of = { image: "swatch", parts: [area, green, output] };

    await caption(browser, component, "押す前：赤で、どの見本にも印は無い。", of);
    await green.click();
    await expect.poll(told).toBe("#2f9e44 / rgba(47, 158, 68, 1)");
    await caption(browser, component, "緑の見本を押した後：印が付き、面も緑になった。", of);
  });

  test("the settings leave the opacity out, make it larger, show only the swatches, leave the value to the app, and take it out of the tab order", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, colorPickerSectionId, component);
    const { area, button, keys, opacity, output, told } = partsOf(playwrightPage(hydrated));
    const { held, large, onlySwatches, opaque, skipped } = colorPickerNames;
    const of = (image: string, name: string, ...parts: (typeof area)[]) => ({
      image,
      parts: [...parts, button(name)],
    });

    await caption(
      browser,
      component,
      "format を変える前：不透明度の棒がある。",
      of("format", opaque, area, output),
    );
    await button(opaque).click();
    await expect.poll(() => opacity.count()).toBe(0);
    await expect.poll(told).toBe("#ff0000 / ");
    await caption(
      browser,
      component,
      "format を hex にした後：棒と見本が消え、値の書き方も変わった。",
      of("format", opaque, area, output),
    );
    await button(opaque).click();
    await expect.poll(() => opacity.count()).toBe(1);

    await caption(browser, component, "size を変える前：幅 240px。", of("size", large, area));
    expect((await sizeOf(area)).height).toBe(120);
    await button(large).click();
    expect((await sizeOf(area)).height).toBe(160);
    await caption(browser, component, "size を xl にした後：幅 320px。", of("size", large, area));
    await button(large).click();

    await button(held).click();
    await area.focus();
    await caption(
      browser,
      component,
      "押す前：アプリは新しい値を受け取らない。",
      of("held", held, area, output),
    );
    await keys.press("Home");
    await expect.poll(told).toBe("rgba(255, 0, 0, 1) / rgba(255, 255, 255, 1)");
    expect(await area.getAttribute("aria-valuenow")).toBe("100");
    await caption(
      browser,
      component,
      "Home を押した後：知らせは届くが、つまみは動かない。",
      of("held", held, area, output),
    );
    await button(held).click();

    await caption(
      browser,
      component,
      "focusable を外す前：Tab で止まる。",
      of("focusable", skipped, area),
    );
    expect(await area.getAttribute("tabindex")).toBe("0");
    await button(skipped).click();
    expect(await area.getAttribute("tabindex")).toBe("-1");
    await caption(
      browser,
      component,
      "focusable を外した後：Tab は飛ばす。",
      of("focusable", skipped, area),
    );
    await button(skipped).click();

    const swatch = button("#1971c2");
    await caption(
      browser,
      component,
      "withPicker を外す前：面と棒がある。",
      of("only-swatches", onlySwatches, swatch),
    );
    await button(onlySwatches).click();
    await expect.poll(() => area.count()).toBe(0);
    await caption(
      browser,
      component,
      "withPicker を外した後：見本だけになった。",
      of("only-swatches", onlySwatches, swatch),
    );
  });
});
