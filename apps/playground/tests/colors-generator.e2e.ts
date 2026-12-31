import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator } from "playwright";
import {
  colorsGeneratorId,
  colorsGeneratorNames,
  colorsGeneratorScope,
} from "#/src/sections/colors-generator-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ColorsGeneratorSection.tsx"));

const component = "generateColors";

const colorOf = (target: Locator) =>
  target.evaluate((element) => {
    for (const animation of element.getAnimations()) animation.finish();
    const canvas = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
    if (canvas === null) throw new Error("the browser gives no 2d canvas");
    canvas.fillStyle = getComputedStyle(element).backgroundColor;
    canvas.fillRect(0, 0, 1, 1);
    return canvas.getImageData(0, 0, 1, 1).data.slice(0, 3).join(" ");
  });

describe("a palette made out of one colour in the playground", () => {
  test("a typed colour paints the Button, the lightness picks another shade, and the hue turns", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, colorsGeneratorId, component);
    const section = inSection(playwrightPage(hydrated), colorsGeneratorId);
    const button = section.getByRole("button", { name: colorsGeneratorNames.button, exact: true });
    const read = (name: string) => section.getByLabel(name, { exact: true });
    const shades = section.getByRole("group", { name: colorsGeneratorNames.shades });
    const input = section.getByRole("textbox", { name: colorsGeneratorNames.input });
    const check = (name: string) => section.getByRole("checkbox", { name, exact: true });
    const parts = [section.locator(`#${colorsGeneratorScope}`)];

    const typed = { image: "generate-typed", parts };
    await expect.poll(() => colorOf(button)).toBe("34 197 94");
    await caption(
      browser,
      component,
      "変える前：#22c55e から作った 10 色。ボタンはこの緑になる。",
      typed,
    );
    await input.fill("#e11d48");
    await expect.poll(() => colorOf(button)).toBe("225 29 72");
    expect(await read(colorsGeneratorNames.base).textContent()).toBe("6");
    await caption(
      browser,
      component,
      "変えた後：#e11d48 を入力。10 色とボタンが、この赤に変わる。",
      typed,
    );

    await input.fill("#22c55e");
    await expect.poll(() => colorOf(button)).toBe("34 197 94");
    const auto = { image: "generate-auto", parts };
    await caption(browser, component, "変える前：baseShade は 6。渡した緑が 6 番になる。", auto);
    await check(colorsGeneratorNames.auto).click();
    await expect.poll(() => read(colorsGeneratorNames.base).textContent()).toBe("3");
    expect(await read(colorsGeneratorNames.hex).textContent()).toBe("#168c41");
    await expect.poll(() => colorOf(button)).toBe("22 140 65");
    await caption(
      browser,
      component,
      "変えた後：baseShade は auto。渡した緑は 3 番になり、ボタンは 6 番の濃い緑になる。",
      auto,
    );
    await check(colorsGeneratorNames.auto).click();
    await expect.poll(() => colorOf(button)).toBe("34 197 94");

    const turned = { image: "generate-turned", parts };
    const lightest = shades.locator(":scope > *").first();
    const before = await colorOf(lightest);
    await caption(browser, component, "変える前：hueShift は 0。10 色とも同じ色あい。", turned);
    await check(colorsGeneratorNames.turn).click();
    await expect.poll(() => read(colorsGeneratorNames.base).textContent()).toBe("6");
    await expect.poll(() => colorOf(lightest)).not.toBe(before);
    expect(await colorOf(button)).toBe("34 197 94");
    await caption(
      browser,
      component,
      "変えた後：hueShift は 60。明るい側は黄色へ、暗い側は青緑へ寄る。ボタンの色は変わらない。",
      turned,
    );
  });
});
