import type { Locator } from "playwright";
import { describe, expect, inject, test } from "vite-plus/test";
import { themeDefaultsNames, themeDefaultsValues } from "#/src/sections/theme-defaults-setups.ts";
import { computed, type Expected, inEveryEngine, openPage } from "#/tests/support/playground.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

const url = urlOfSections(inject("playgroundUrl"), "../src/sections/ThemeDefaultsSection.tsx");

const heightOf = (expected: Expected, size: string) => expected(`--osechi-control-height-${size}`);

async function rootOf(element: Locator) {
  return {
    tag: await element.evaluate((node) => node.tagName),
    variant: await element.getAttribute("data-variant"),
    height: await computed(element, "height"),
    classes: (await element.getAttribute("class"))?.split(/\s+/) ?? [],
    href: await element.getAttribute("href"),
  };
}

inEveryEngine((browser) => {
  describe.each([false, true])("the Theme defaults section, with scripts on: %s", (scripts) => {
    test("a Button given nothing takes the provider's default variant, size and root class, one given its own keeps them, and the withProps link renders an <a> with its href and the declared height of its own size over the theme's", async () => {
      const { page, expected, close } = await openPage(browser(), url, {
        javaScriptEnabled: scripts,
      });
      try {
        const fromTheme = await rootOf(
          page.getByRole("button", { name: themeDefaultsNames.fromTheme, exact: true }),
        );
        const ownProps = await rootOf(
          page.getByRole("button", { name: themeDefaultsNames.ownProps, exact: true }),
        );
        const link = await rootOf(
          page.getByRole("link", { name: themeDefaultsNames.link, exact: true }),
        );

        expect(fromTheme).toMatchObject({
          tag: "BUTTON",
          variant: themeDefaultsValues.variant,
          height: heightOf(expected, themeDefaultsValues.size),
        });
        expect(fromTheme.classes).toContain(themeDefaultsValues.rootClass);
        expect(ownProps).toMatchObject({
          variant: themeDefaultsValues.ownVariant,
          height: heightOf(expected, themeDefaultsValues.ownSize),
        });
        expect(ownProps.classes).toContain(themeDefaultsValues.rootClass);
        expect(link).toMatchObject({
          tag: "A",
          href: themeDefaultsValues.linkHref,
          variant: themeDefaultsValues.variant,
          height: heightOf(expected, themeDefaultsValues.linkSize),
        });
        expect(link.classes).toContain(themeDefaultsValues.rootClass);
        expect(await page.locator(themeDefaultsValues.linkHref).count()).toBe(1);
      } finally {
        await close();
      }
    });
  });
});
