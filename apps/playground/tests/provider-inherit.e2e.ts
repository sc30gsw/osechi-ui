import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import {
  themeInheritId,
  themeInheritNames,
  themeInheritRadius,
} from "#/src/sections/theme-inherit-setups.ts";

const test = base.extend(showsOnly("../src/sections/ThemeInheritSection.tsx"));

const component = "OsechiProvider inherit";

function sectionOf(page: Page) {
  return inSection(page, themeInheritId);
}

function lookOf(page: Page, name: string) {
  return sectionOf(page)
    .getByRole("button", { name, exact: true })
    .evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        variant: element.dataset.variant,
        radius: style.borderTopLeftRadius,
        primary: style.getPropertyValue("--osechi-color-primary-6"),
      };
    });
}

describe("inherit of OsechiProvider in a freshly hydrated page", () => {
  test(
    "a button under an inner provider looks as the outer theme says, takes the library's look when inherit is turned off, and the outer look again when it is turned on",
    { tags: ["rule:provider-inherit-starts-from-defaults"] },
    async ({ browser, hydrated }) => {
      await focusOn(browser, themeInheritId, component);
      const page = playwrightPage(hydrated);
      const section = sectionOf(page);
      const outer = await lookOf(page, themeInheritNames.outer);
      expect(outer.variant).toBe("outline");
      expect(outer.radius).toBe(themeInheritRadius);

      await caption(
        browser,
        component,
        `Step 1. Before: both buttons have the outer theme's outline, its corners of ${themeInheritRadius} and its grape colour.`,
      );
      expect(await lookOf(page, themeInheritNames.inner)).toEqual(outer);

      await section.getByRole("button", { name: themeInheritNames.leave, exact: true }).click();
      await expect
        .poll(async () => (await lookOf(page, themeInheritNames.inner)).variant)
        .toBe("filled");
      await caption(
        browser,
        component,
        "Step 2. After turning inherit off: the inner button is filled, blue and has the library's own corners, and the outer button is as it was.",
      );
      const inner = await lookOf(page, themeInheritNames.inner);
      expect(inner.radius).not.toBe(themeInheritRadius);
      expect(inner.primary).not.toBe(outer.primary);
      expect(await lookOf(page, themeInheritNames.outer)).toEqual(outer);

      await section.getByRole("button", { name: themeInheritNames.follow, exact: true }).click();
      await expect.poll(() => lookOf(page, themeInheritNames.inner)).toEqual(outer);
      await caption(
        browser,
        component,
        "Step 3. After turning inherit on again: the inner button has the outer theme's look back.",
      );
    },
  );
});
