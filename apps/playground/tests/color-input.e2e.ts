import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  colorInputNames,
  colorInputPortals,
  colorInputSectionId,
} from "#/src/sections/color-input-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const test = base.extend(showsOnly("../src/sections/ColorInputSection.tsx"));

const component = "ColorInput";
const portals = Object.values(colorInputPortals).map((id) => `#${id}`);

const partsOf = (page: ReturnType<typeof playwrightPage>) => {
  const section = inSection(page, colorInputSectionId);
  const output = section.getByRole("status", { name: colorInputNames.told, exact: true });
  const dropdown = (of: keyof typeof colorInputPortals) => inSection(page, colorInputPortals[of]);
  const slider = (name: string) => dropdown("picker").getByRole("slider", { name, exact: true });
  const field = (name: string) => section.getByRole("textbox", { name, exact: true });
  return {
    area: slider(colorInputNames.area),
    button: (name: string) => section.getByRole("button", { name, exact: true }),
    field,
    ink: field(colorInputNames.ink),
    keys: page.keyboard,
    opacity: slider(colorInputNames.opacity),
    output,
    swatch: (of: keyof typeof colorInputPortals, name: string) =>
      dropdown(of).getByRole("button", { name, exact: true }),
    told: () => output.textContent(),
  };
};

describe("the colour field on a freshly hydrated page", () => {
  test("a typed colour reaches the app, and a text that is no colour is put right", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, colorInputSectionId, component, portals);
    const { ink, keys, output, told } = partsOf(playwrightPage(hydrated));
    const of = (image: string) => ({ image, parts: [ink, output] });

    await caption(browser, component, "入力の前：青。", of("typed"));
    await ink.fill("#2f9e44");
    await expect.poll(told).toBe("#2f9e44 / #2f9e44");
    await caption(
      browser,
      component,
      "入力の後：左の見本も緑になり、アプリにも届いた。",
      of("typed"),
    );

    await ink.fill("#2f9e4");
    await caption(browser, component, "離れる前：色として読めない文字。", of("put-right"));
    await keys.press("Tab");
    await expect.poll(() => ink.inputValue()).toBe("#2f9e44");
    await caption(browser, component, "離れた後：最後の色に戻った。", of("put-right"));
  });

  test("the dropdown opens with the focus and writes the colour that is picked", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, colorInputSectionId, component, portals);
    const { area, ink, keys, output, swatch, told } = partsOf(playwrightPage(hydrated));

    await caption(browser, component, "入る前：吹き出しは閉じている。", {
      image: "opens",
      parts: [ink],
    });
    await ink.click();
    await expect.poll(() => area.isVisible()).toBe(true);
    await caption(browser, component, "入った後：色を選ぶ面が開いた。", {
      image: "opens",
      parts: [ink, area],
    });
    const green = swatch("picker", "#2b8a3e");
    await caption(browser, component, "見本を押す前：青。", {
      image: "picked",
      parts: [ink, green, output],
    });
    await green.click();
    await expect.poll(told).toBe("#2b8a3e / #2b8a3e");
    await caption(browser, component, "見本を押した後：値が変わり、吹き出しは開いたまま。", {
      image: "picked",
      parts: [ink, green, output],
    });
    await keys.press("Escape");
    await expect.poll(() => area.count()).toBe(0);
    await keys.type("0");
    await expect.poll(() => ink.inputValue()).toBe("#2b8a3e0");
  });

  test("a press of a swatch closes the dropdown of a field that asks for it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, colorInputSectionId, component, portals);
    const { field, swatch } = partsOf(playwrightPage(hydrated));
    const shadow = field(colorInputNames.shadow);
    const red = swatch("swatches", "#c92a2a");

    await shadow.click();
    await expect.poll(() => red.isVisible()).toBe(true);
    await caption(browser, component, "押す前：見本だけの吹き出し。", {
      image: "closes",
      parts: [shadow, red],
    });
    await red.click();
    await expect.poll(() => red.count()).toBe(0);
    expect(await shadow.inputValue()).toBe("#c92a2a");
    await caption(browser, component, "押した後：値が入り、吹き出しが閉じた。", {
      image: "closes",
      parts: [shadow],
    });
  });

  test("the settings change the format, the size, and what the user can do", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, colorInputSectionId, component, portals);
    const { area, button, ink, keys, output, told } = partsOf(playwrightPage(hydrated));
    const { held, large, pickedOnly, plain, readOnly, rgba } = colorInputNames;
    const of = (image: string, name: string) => ({ image, parts: [ink, button(name)] });
    const toTheMiddle = () => ink.evaluate((node) => node.scrollIntoView({ block: "center" }));

    await caption(browser, component, "format を変える前：hex。", of("format", rgba));
    await button(rgba).click();
    await expect.poll(() => ink.inputValue()).toBe("rgba(25, 113, 194, 1)");
    await caption(
      browser,
      component,
      "format を rgba にした後：値を書き直した。",
      of("format", rgba),
    );
    await button(rgba).click();
    await expect.poll(() => ink.inputValue()).toBe("#1971c2");

    const { height } = await sizeOf(ink);
    await caption(browser, component, "size を変える前：sm。", of("size", large));
    await button(large).click();
    expect((await sizeOf(ink)).height).toBeGreaterThan(height);
    await caption(
      browser,
      component,
      "size を xl にした後：見本も大きくなった。",
      of("size", large),
    );
    await button(large).click();

    await button(pickedOnly).click();
    expect(await ink.getAttribute("readonly")).not.toBeNull();
    await ink.click();
    await expect.poll(() => area.isVisible()).toBe(true);
    await keys.press("Escape");
    await expect.poll(() => area.count()).toBe(0);
    await button(pickedOnly).click();

    await button(readOnly).click();
    await ink.click();
    expect(await area.count()).toBe(0);
    await button(readOnly).click();

    await toTheMiddle();
    await caption(browser, component, "見本を消す前：左に見本がある。", of("plain", plain));
    await button(plain).click();
    await caption(
      browser,
      component,
      "withPreview を外した後：文字だけになった。",
      of("plain", plain),
    );
    await button(plain).click();

    await toTheMiddle();
    await caption(browser, component, "アプリが受け取らない色を入れる前：青。", {
      image: "held",
      parts: [ink, output],
    });
    await button(held).click();
    await ink.fill("#000000");
    await expect.poll(told).toBe("#1971c2 / #000000");
    await expect.poll(() => ink.inputValue()).toBe("#1971c2");
    await caption(browser, component, "アプリが受け取らない色を入れた後：元に戻った。", {
      image: "held",
      parts: [ink, output],
    });
  });
});
