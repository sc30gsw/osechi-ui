import { afterAll, beforeAll, describe, expect, inject, test } from "vite-plus/test";
import {
  type Palette,
  palettes,
  paletteToken,
  primaryPalette,
} from "../../../packages/core/src/color-table";
import {
  library,
  builtRootPart,
  builtStableClass,
  themeModule,
} from "../../../packages/core/tests/built-library";
import { nestedThemeNames, nestedThemes } from "#/src/sections/theme-setups.ts";
import {
  computed,
  inEveryEngine,
  lookOf,
  openPage,
  type OpenPage,
} from "#/tests/support/playground.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

const url = urlOfSections(
  inject("playgroundUrl"),
  "../src/sections/ButtonSection.tsx",
  "../src/sections/TextInputSection.tsx",
  "../src/sections/TabsSection.tsx",
  "../src/sections/StylesApiSection.tsx",
);

inEveryEngine((browser) => {
  describe("a Button with scripts off", () => {
    let opened: OpenPage;

    beforeAll(async () => {
      opened = await openPage(browser(), url, {
        javaScriptEnabled: false,
        reducedMotion: "reduce",
      });
    });

    afterAll(async () => {
      await opened.close();
    });

    test("the <button> named exactly Default is on the page with scripts off and has the library's background, text colour and height", async () => {
      const { page, expected } = opened;
      const button = page.getByRole("button", { name: "Default", exact: true });

      expect(await button.evaluate((node) => node.tagName)).toBe("BUTTON");

      expect(await computed(button, "background-color")).toBe(
        expected(paletteToken(primaryPalette, "6")),
      );
      expect(await computed(button, "color")).toBe(
        expected(paletteToken(primaryPalette, "contrast")),
      );
      expect(await computed(button, "height")).toBe(expected("--osechi-control-height-sm"));
    });

    test(
      "a consumer's plain class beats the library default it targets with scripts off, and nothing else",
      { tags: ["rule:consumer-needs-stylex-build"] },
      async () => {
        const { page, expected } = opened;
        const overridden = page.getByTestId("overridden");

        expect(await computed(overridden, "background-color")).toBe(expected("danger"));
        expect(await computed(overridden, "color")).toBe(
          expected(paletteToken(primaryPalette, "contrast")),
        );
        expect(await computed(overridden, "height")).toBe(expected("--osechi-control-height-sm"));
        expect(await computed(overridden, "border-top-left-radius")).toBe(
          expected("--osechi-radius-3xl"),
        );
      },
    );

    test(
      "with scripts off, the theme's primaryColor re-themes the Button, its hover and its light variant, the selected tab, the focused text input and the focus ring",
      { tags: ["rule:palettes-shades-const-lists"] },
      async () => {
        const { page, expected } = opened;
        const other = palettes.find((palette) => palette !== primaryPalette) ?? primaryPalette;
        const shade = (name: Parameters<typeof paletteToken>[1]) =>
          expected(paletteToken(other, name));
        const rule = themeModule.themeStyleSheet(library.createTheme({ primaryColor: other }), {
          selector: ":root",
        });
        await page.evaluate((text) => {
          const style = document.createElement("style");
          style.nonce = document.querySelector<HTMLElement>("[nonce]")?.nonce ?? "";
          style.id = "primary-override";
          style.textContent = text;
          document.head.append(style);
        }, rule ?? "");
        const button = page.getByTestId("default");
        const selectedTab = page.getByRole("tab", { selected: true }).first();

        try {
          await expect.poll(() => computed(button, "background-color")).toBe(shade("6"));
          expect(await computed(button, "outline-color")).toBe(shade("6"));
          await expect
            .poll(() => computed(page.getByTestId("light"), "background-color"))
            .toBe(shade("1"));
          await expect.poll(() => computed(selectedTab, "border-bottom-color")).toBe(shade("6"));
          await button.hover();
          await expect.poll(() => computed(button, "background-color")).toBe(shade("7"));
          const email = page.getByRole("textbox", { name: "Email" });
          await email.focus();
          await page.keyboard.press("ArrowRight");
          await expect.poll(() => computed(email, "border-top-color")).toBe(shade("6"));
        } finally {
          await page.evaluate(() => document.getElementById("primary-override")?.remove());
          await page.getByRole("heading").first().hover();
        }
      },
    );

    test.each([
      [nestedThemeNames.outerIsland, nestedThemes.outer, nestedThemes.inner],
      [nestedThemeNames.innerScope, nestedThemes.inner, nestedThemes.outer],
      [nestedThemeNames.innerIsland, nestedThemes.inner, nestedThemes.outer],
    ])(
      "with scripts off, %s is painted by the nearest provider's primaryColor in that element's own scheme, under an outer provider whose selector is an id",
      async (name, nearest, outer) => {
        const button = opened.page.getByRole("button", { name });
        const paletteHere = (primaryColor: Palette) =>
          button.evaluate(
            (element, token) => {
              const probe = document.createElement("span");
              probe.style.color = `var(${token})`;
              element.append(probe);
              const colour = getComputedStyle(probe).color;
              probe.remove();
              return colour;
            },
            paletteToken(primaryColor, "6"),
          );
        const wanted = await paletteHere(nearest.primaryColor);

        expect(wanted).not.toBe(await paletteHere(outer.primaryColor));
        expect(await computed(button, "background-color")).toBe(wanted);
      },
    );

    test("with scripts off, the consumer's rule for the class that classes.root names beats the library's style it targets, and nothing else", async () => {
      const { page, expected } = opened;
      const button = page.getByRole("button", { name: "Class from classes.root" });

      expect(await computed(button, "background-color")).toBe(expected("danger"));
      expect(await computed(button, "color")).toBe(
        expected(paletteToken(primaryPalette, "contrast")),
      );
      expect(await computed(button, "height")).toBe(expected("--osechi-control-height-sm"));
    });

    test("with scripts off, unstyled leaves a button looking like a button the library does not style, and keeps the stable class", async () => {
      const section = opened.page.getByRole("region", { name: "Styles API", exact: true });
      const button = section.getByRole("button", { name: "Unstyled", exact: true });

      expect(
        await lookOf(button),
        "packages/core/src/part-sources.ts: with unstyled, leave out the library's classes, so the Unstyled button looks like the Plain button the library does not style, in every property lookOf reads",
      ).toEqual(await lookOf(section.getByRole("button", { name: "Plain button", exact: true })));
      expect((await button.getAttribute("class"))?.split(/\s+/)).toContain(
        builtStableClass("Button", builtRootPart),
      );
    });
  });
});
