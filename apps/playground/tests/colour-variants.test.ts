import type { Locator, Page } from "playwright";
import { describe, expect, inject, test } from "vite-plus/test";
import {
  colourVariantsNames,
  colourVariantsValues,
} from "#/src/sections/colour-variants-setups.ts";
import { computed, inEveryEngine, openPage, scriptModes } from "#/tests/support/playground.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

const url = urlOfSections(inject("playgroundUrl"), "../src/sections/ColourVariantsSection.tsx");
const white = "rgb(255, 255, 255)";

function button(page: Page, name: string): Locator {
  return page.getByRole("button", { name, exact: true });
}

inEveryEngine((browser) => {
  describe.each(scriptModes)("the Colour and variants section, with scripts %s", (_, scripts) => {
    test("white paints the surface, gradient draws the default and a given gradient, orange is not yellow, autoContrast={false} makes the text white, a theme's primaryShade and defaultGradient reach the Buttons under its provider, and a disabled field is half opaque", async () => {
      const { page, expected, close } = await openPage(browser(), url, {
        javaScriptEnabled: scripts,
      });
      try {
        const style = (name: string, property: string) => computed(button(page, name), property);

        expect(await button(page, colourVariantsNames.white).getAttribute("data-variant")).toBe(
          "white",
        );
        await expect
          .poll(async () => style(colourVariantsNames.white, "background-color"))
          .toBe(expected("--osechi-color-surface"));
        expect(await style(colourVariantsNames.defaultGradient, "background-image")).toMatch(
          /^linear-gradient\(45deg, /,
        );
        expect(await style(colourVariantsNames.givenGradient, "background-image")).toMatch(
          new RegExp(`^linear-gradient\\(${colourVariantsValues.gradient.deg}deg, `),
        );
        expect(await style(colourVariantsNames.orange, "background-color")).not.toBe(
          await style(colourVariantsNames.yellow, "background-color"),
        );
        expect(await style(colourVariantsNames.yellow, "color")).not.toBe(white);
        expect(await style(colourVariantsNames.withoutAutoContrast, "color")).toBe(white);
        expect(await style(colourVariantsNames.primaryShade, "background-color")).toBe(
          await style(colourVariantsNames.shadeReference, "background-color"),
        );
        expect(await style(colourVariantsNames.themedGradient, "background-image")).toMatch(
          new RegExp(`^linear-gradient\\(${colourVariantsValues.defaultGradient.deg}deg, `),
        );
        expect(
          await computed(
            page.getByRole("textbox", { name: colourVariantsNames.disabledField, exact: true }),
            "opacity",
          ),
        ).toBe("0.5");
        expect(await page.locator(colourVariantsValues.href).count()).toBe(1);
      } finally {
        await close();
      }
    });
  });
});
