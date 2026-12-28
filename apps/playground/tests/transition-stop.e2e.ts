import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import {
  schemeFadeId,
  schemeFadeNames,
  schemeFadeSection,
  schemeFadeSeconds,
} from "#/src/sections/scheme-fade-setups.ts";

const test = base.extend(showsOnly("../src/sections/SchemeFadeSection.tsx"));

const component = "createColorScheme keepTransitions";
const fadeMilliseconds = schemeFadeSeconds * 1000;
const aWhile = 400;

function sectionOf(page: Page) {
  return page.getByRole("region", { name: schemeFadeSection });
}

function boxColour(page: Page): Promise<string> {
  return sectionOf(page)
    .getByLabel(schemeFadeNames.box)
    .evaluate((element) => getComputedStyle(element).backgroundColor);
}

const pause = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

describe("keepTransitions of createColorScheme in a freshly hydrated page", () => {
  test(
    "a change of the scheme turns the box's colour at once, and with keepTransitions the box fades over the time of its transition",
    { tags: ["rule:colour-scheme-keep-transitions"] },
    async ({ browser, hydrated }) => {
      await focusOn(browser, schemeFadeId, component);
      const page = playwrightPage(hydrated);
      const section = sectionOf(page);
      const light = await boxColour(page);
      const scheme = section.getByLabel(schemeFadeNames.scheme);
      await caption(
        browser,
        component,
        `Step 1. Before: keepTransitions is off and the box is in the light scheme, with a ${schemeFadeSeconds} s transition on its colour.`,
      );
      await expect.poll(() => scheme.textContent()).toBe("light");

      await section.getByRole("button", { name: schemeFadeNames.switch }).click();
      await expect.poll(() => scheme.textContent()).toBe("dark");
      await pause(aWhile);
      const dark = await boxColour(page);
      await caption(
        browser,
        component,
        "Step 2. After pressing Switch with keepTransitions off: the box shows its dark colour at once, with no fade.",
      );
      expect(dark).not.toBe(light);
      await pause(fadeMilliseconds);
      expect(await boxColour(page)).toBe(dark);
      await expect.poll(() => section.getByLabel(schemeFadeNames.stops).textContent()).toBe("1");

      await section.getByLabel(schemeFadeNames.keep).check();
      await caption(
        browser,
        component,
        "Step 3. Before: keepTransitions is on and the box is dark.",
      );
      await section.getByRole("button", { name: schemeFadeNames.switch }).click();
      await expect.poll(() => scheme.textContent()).toBe("light");
      await pause(aWhile);
      const midway = await boxColour(page);
      await caption(
        browser,
        component,
        `Step 4. After pressing Switch with keepTransitions on: the box is part way back to light, and takes ${schemeFadeSeconds} s to get there.`,
      );
      expect(midway).not.toBe(dark);
      expect(midway).not.toBe(light);
      await expect.poll(() => boxColour(page), { timeout: fadeMilliseconds + 2000 }).toBe(light);
      expect(await section.getByLabel(schemeFadeNames.stops).textContent()).toBe("1");
    },
  );
});
