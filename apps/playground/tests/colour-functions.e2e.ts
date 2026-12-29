import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import {
  colourFunctionsId,
  colourFunctionsNames,
  colourFunctionsSamples,
  colourFunctionsSection,
} from "#/src/sections/colour-functions-setups.ts";

const test = base.extend(showsOnly("../src/sections/ColourFunctionsSection.tsx"));

const component = "colour functions";

function sectionOf(page: Page) {
  return page.getByRole("region", { name: colourFunctionsSection });
}

describe("the colour functions in a freshly hydrated page", () => {
  test(
    "a colour the user types is read by toRgba, darkened, lightened, given an alpha and measured, its function's name in any case, an oklch() colour among them, and a text that is no colour reads as opaque black",
    { tags: ["rule:colour-functions-reference"] },
    async ({ browser, hydrated }) => {
      await focusOn(browser, colourFunctionsId, component);
      const page = playwrightPage(hydrated);
      const section = sectionOf(page);
      const read = (name: string) => section.getByLabel(name, { exact: true });
      const input = section.getByRole("textbox", { name: colourFunctionsNames.input });

      await caption(
        browser,
        component,
        "Step 1. Before: nothing is typed, so the text is no colour and every function reads it as opaque black.",
      );
      await expect.poll(() => read(colourFunctionsNames.rgba).textContent()).toBe("0, 0, 0, 1");
      expect(await read(colourFunctionsNames.light).textContent()).toBe("false");

      await input.fill(colourFunctionsSamples.hex);
      await expect
        .poll(() => read(colourFunctionsNames.rgba).textContent())
        .toBe("18, 184, 134, 1");
      await caption(
        browser,
        component,
        "Step 2. After typing #12B886: toRgba reads 18, 184, 134, 1, darken by 20% gives rgba(14, 147, 107, 1), lighten by 20% gives rgba(65, 198, 158, 1), alpha 0.5 gives rgba(18, 184, 134, 0.5), and the colour is light.",
      );
      expect(await read(colourFunctionsNames.darken).textContent()).toBe("rgba(14, 147, 107, 1)");
      expect(await read(colourFunctionsNames.lighten).textContent()).toBe("rgba(65, 198, 158, 1)");
      expect(await read(colourFunctionsNames.alpha).textContent()).toBe("rgba(18, 184, 134, 0.5)");
      expect(await read(colourFunctionsNames.luminance).textContent()).toBe("0.36");
      expect(await read(colourFunctionsNames.light).textContent()).toBe("true");

      await caption(
        browser,
        component,
        "Step 3. Before: an hsla colour is typed in place of the hex colour.",
      );
      await input.fill(colourFunctionsSamples.hsl);
      await expect
        .poll(() => read(colourFunctionsNames.rgba).textContent())
        .toBe("96, 32, 96, 0.75");
      await caption(
        browser,
        component,
        "Step 4. After typing the hsla colour: toRgba reads 96, 32, 96, 0.75, and the colour is not light.",
      );
      expect(await read(colourFunctionsNames.light).textContent()).toBe("false");

      await input.fill(colourFunctionsSamples.capitals);
      await expect
        .poll(() => read(colourFunctionsNames.rgba).textContent())
        .toBe("18, 184, 134, 1");
      await caption(
        browser,
        component,
        "Step 5. After typing RGB(18 184 134) in capitals: toRgba reads 18, 184, 134, 1 as it does in lower case, and the colour is light.",
      );
      expect(await read(colourFunctionsNames.darken).textContent()).toBe("rgba(14, 147, 107, 1)");
      expect(await read(colourFunctionsNames.light).textContent()).toBe("true");

      await input.fill(colourFunctionsSamples.oklch);
      await expect
        .poll(() => read(colourFunctionsNames.rgba).textContent())
        .toBe("50, 102, 154, 1");
      await caption(
        browser,
        component,
        "Step 6. After typing oklch(0.5 0.1 250): toRgba reads 50, 102, 154, 1, darken gives rgba(40, 82, 123, 1), the luminance is 0.13 and not the lightness 0.5, and the colour is not light.",
      );
      expect(await read(colourFunctionsNames.darken).textContent()).toBe("rgba(40, 82, 123, 1)");
      expect(await read(colourFunctionsNames.lighten).textContent()).toBe("rgba(91, 133, 174, 1)");
      expect(await read(colourFunctionsNames.luminance).textContent()).toBe("0.13");
      expect(await read(colourFunctionsNames.light).textContent()).toBe("false");

      await input.fill(colourFunctionsSamples.nothing);
      await expect.poll(() => read(colourFunctionsNames.rgba).textContent()).toBe("0, 0, 0, 1");
    },
  );
});
