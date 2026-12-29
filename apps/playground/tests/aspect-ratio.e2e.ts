import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  aspectRatioImageName,
  aspectRatioSectionId,
  type aspectRatioToggles,
} from "#/src/sections/aspect-ratio-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/AspectRatioSection.tsx"));

const component = "AspectRatio";

describe("an image in an AspectRatio", () => {
  test("is a square until ratio changes its height, keeps its own style, and takes its own size when the AspectRatio is unstyled", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, aspectRatioSectionId, component);
    const section = inSection(playwrightPage(hydrated), aspectRatioSectionId);
    const flip = (name: (typeof aspectRatioToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    const image = () =>
      section.getByRole("img", { name: aspectRatioImageName }).evaluate((node) => {
        const { width, height } = node.getBoundingClientRect();
        return {
          width: Math.round(width),
          height: Math.round(height),
          fit: getComputedStyle(node).objectFit,
        };
      });

    await caption(
      browser,
      component,
      "Before: no ratio is given, so the 480 by 360 image is a 320 px square, cropped at its sides.",
    );
    expect(await image()).toEqual({ width: 320, height: 320, fit: "cover" });

    await flip("Ratio 16 / 9");
    await caption(
      browser,
      component,
      "After: ratio is 16 / 9, so the image is 320 by 180, cropped at its top and bottom.",
    );
    expect(await image()).toEqual({ width: 320, height: 180, fit: "cover" });

    await flip("The image's own style");
    await caption(
      browser,
      component,
      "After: the image's own style asks for 200 px, a ratio of 2 and no crop, and it wins.",
    );
    expect(await image()).toEqual({ width: 200, height: 100, fit: "contain" });

    await flip("The image's own style");
    await caption(
      browser,
      component,
      "Before: the image's own style is off again, so it is back to 320 by 180.",
    );
    expect(await image()).toEqual({ width: 320, height: 180, fit: "cover" });

    await flip("Unstyled");
    await caption(
      browser,
      component,
      "After: the AspectRatio is unstyled, so the image shows whole at its own 480 by 360.",
    );
    expect(await image()).toEqual({ width: 480, height: 360, fit: "fill" });
  });
});
