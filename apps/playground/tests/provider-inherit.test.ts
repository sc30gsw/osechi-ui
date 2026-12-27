import type { Locator } from "playwright";
import { expect, inject, test } from "vite-plus/test";
import {
  themeInheritId,
  themeInheritNames,
  themeInheritSwitchScope,
} from "#/src/sections/theme-inherit-setups.ts";
import { computed, inEveryEngine, openPage } from "#/tests/support/playground.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

const url = urlOfSections(inject("playgroundUrl"), "../src/sections/ThemeInheritSection.tsx");

async function lookOf(button: Locator) {
  return {
    variant: await button.getAttribute("data-variant"),
    radius: await computed(button, "border-top-left-radius"),
    background: await computed(button, "background-color"),
  };
}

inEveryEngine((browser) => {
  test.each([false, true])(
    "a provider the server renders with inherit={false} inside a themed one keeps its one served style and gives its button the library's look, which works once hydrated, with scripts on: %s",
    { tags: ["rule:provider-inherit-starts-from-defaults"] },
    async (scripts) => {
      const { page, expected, close } = await openPage(
        browser(),
        url,
        { javaScriptEnabled: scripts },
        { sentinels: false },
      );
      try {
        const section = page.locator(`#${themeInheritId}`);
        const button = (name: string) => section.getByRole("button", { name, exact: true });
        const written = await page
          .locator("style")
          .evaluateAll(
            (styles, scope) =>
              styles.map((style) => style.textContent).filter((css) => css.includes(scope)),
            `:where(.${themeInheritSwitchScope})`,
          );
        const served = await (await fetch(url)).text();

        expect(written).toEqual([
          expect.stringContaining("--osechi-spacing-md:calc(1rem * var(--osechi-scale));"),
        ]);
        expect(written.every((css) => served.includes(css))).toBe(true);
        expect(await lookOf(button(themeInheritNames.leave))).toEqual({
          variant: "filled",
          radius: expected("--osechi-radius-3xl"),
          background: expected("--osechi-color-blue-6"),
        });
        expect((await lookOf(button(themeInheritNames.outer))).variant).toBe("outline");

        if (scripts) {
          await button(themeInheritNames.leave).click();
          await button(themeInheritNames.follow).waitFor();
          expect((await lookOf(button(themeInheritNames.inner))).variant).toBe("filled");
        }
      } finally {
        await close();
      }
    },
  );
});
