import type { Locator, Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import {
  themeColoursId,
  themeColoursNames,
  themeColoursSamples,
  themeColoursSection,
} from "#/src/sections/theme-colours-setups.ts";

const test = base.extend(showsOnly("../src/sections/ThemeColoursSection.tsx"));

const component = "theme colours";

function sectionOf(page: Page) {
  return page.getByRole("region", { name: themeColoursSection });
}

function painted(button: Locator, property: "backgroundColor" | "color"): Promise<string> {
  return button.evaluate((element, name) => {
    for (const animation of element.getAnimations()) animation.finish();
    return getComputedStyle(element)[name];
  }, property);
}

describe("the theme's colours in a freshly hydrated page", () => {
  test(
    "a Button names a palette of the theme's colors, takes the theme's black and white as its text, and a virtual colour takes one palette in each scheme",
    { tags: ["rule:theme-colour-keys"] },
    async ({ browser, hydrated }) => {
      await focusOn(browser, themeColoursId, component);
      const page = playwrightPage(hydrated);
      const section = sectionOf(page);
      const button = (name: string) => section.getByRole("button", { name, exact: true });
      const read = (name: string) => section.getByLabel(name, { exact: true });
      const { palette, shade } = themeColoursSamples;
      const painting = button(themeColoursNames.paint(palette));

      await caption(
        browser,
        component,
        "Step 1. Before: the theme's own palette paints its shade 6, salmon, with the theme's black as the text, and the colour functions name the tokens it reads.",
      );
      await expect.poll(() => painted(painting, "backgroundColor")).toBe("rgb(250, 128, 114)");
      expect(await painted(painting, "color")).toBe("rgb(26, 26, 46)");
      expect(await painted(button(themeColoursNames.paint(shade)), "backgroundColor")).toBe(
        "rgb(255, 160, 143)",
      );
      expect(await read(themeColoursNames.themeColor(palette)).textContent()).toBe(
        `var(--osechi-color-${palette}-6)`,
      );
      expect(await read(themeColoursNames.contrastColor(palette)).textContent()).toBe(
        `var(--osechi-color-${palette}-contrast)`,
      );

      await caption(
        browser,
        component,
        "Step 2. The accent virtual colour paints as teal in the light scheme and as grape in the dark scheme.",
      );
      for (const scheme of ["light", "dark"]) {
        const island = section.getByRole("group", { name: themeColoursNames.island(scheme) });
        const accent = island.getByRole("button", { name: themeColoursNames.accentIn(scheme) });
        const palette = island.getByRole("button", { name: themeColoursNames.paletteIn(scheme) });
        expect(await painted(accent, "backgroundColor"), scheme).toBe(
          await painted(palette, "backgroundColor"),
        );
        expect(await painted(accent, "color"), scheme).toBe(await painted(palette, "color"));
      }

      await button(themeColoursNames.autoContrast).click();
      await expect.poll(() => painted(painting, "color")).toBe("rgb(255, 250, 240)");
      await caption(
        browser,
        component,
        "Step 3. After turning the theme's autoContrast off: the palette's Button's text is the theme's white, and getContrastColor names the white token.",
      );
      expect(await read(themeColoursNames.contrastColor(palette)).textContent()).toBe(
        "var(--osechi-color-white,#fff)",
      );
    },
  );
});
