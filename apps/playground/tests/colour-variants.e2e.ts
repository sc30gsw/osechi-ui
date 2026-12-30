import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { colourVariantsNames } from "#/src/sections/colour-variants-setups.ts";
import { located, test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import type { Target } from "#/tests/support/targets.ts";

const test = base.extend(showsOnly("../src/sections/ColourVariantsSection.tsx"));

const field: Target = { role: "textbox", name: colourVariantsNames.field };
const white: Target = { role: "button", name: colourVariantsNames.white };
const typed = "focused by a click";

describe("the Colour and variants section in a freshly hydrated page", () => {
  test("a click in the field draws its 2px focus ring over its edge, typing keeps it, the white Button changes its background under the pointer, and Tab skips the disabled field", async ({
    browser,
    screen,
    styleOf,
  }) => {
    const restingWhite = await styleOf(white, "background-color");
    await located(screen, white).hover();
    await expect.poll(() => styleOf(white, "background-color")).not.toBe(restingWhite);

    await located(screen, field).click();
    await located(screen, field).fill(typed);
    expect(await styleOf(field, "outline-style")).toBe("solid");
    await expect.poll(() => styleOf(field, "outline-width")).toBe("2px");
    expect(await styleOf(field, "outline-offset")).toBe("-1px");
    await expect(located(screen, field)).toHaveValue(typed);

    await browser.keyboard.press("Tab");
    expect(
      await browser.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? null),
    ).not.toBe(colourVariantsNames.disabledField);
  });
});
