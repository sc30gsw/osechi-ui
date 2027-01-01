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

const component = "テーマの色";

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
      const still = {
        image: "theme-colours-text",
        parts: [painting, read(themeColoursNames.contrastColor(palette))],
      };

      await caption(
        browser,
        component,
        "変える前：テーマの palette は 6 番目の色（サーモン）で塗られ、文字はテーマの black。右の関数は、その色の変数を返す。",
        still,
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
        "仮想の色 accent は、明るい画面で teal、暗い画面で grape になる。",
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
        "変えた後：autoContrast を切った。文字はテーマの white になり、getContrastColor も white の変数を返す。",
        still,
      );
      expect(await read(themeColoursNames.contrastColor(palette)).textContent()).toBe(
        "var(--osechi-color-white,#fff)",
      );
    },
  );

  test(
    "a press gives accent other palettes, and action, a virtual colour over accent, follows in each scheme",
    { tags: ["rule:theme-colour-keys"] },
    async ({ browser, hydrated }) => {
      const title = "仮想の色の上の仮想の色";
      await focusOn(browser, themeColoursId, title);
      const section = sectionOf(playwrightPage(hydrated));
      const islands = (["light", "dark"] as const).map((scheme) => ({
        scheme,
        island: section.getByRole("group", { name: themeColoursNames.island(scheme) }),
      }));
      const button = (at: number, name: (scheme: string) => string) => {
        const { scheme, island } = islands[at];
        return island.getByRole("button", { name: name(scheme), exact: true });
      };
      const still = {
        image: "theme-colours-layers",
        parts: [0, 1].map((at) => button(at, themeColoursNames.actionIn)),
      };
      const follows = async () => {
        for (const at of [0, 1]) {
          for (const property of ["backgroundColor", "color"] as const) {
            expect(await painted(button(at, themeColoursNames.actionIn), property)).toBe(
              await painted(button(at, themeColoursNames.paletteIn), property),
            );
          }
        }
        const [light, dark] = await Promise.all(
          [0, 1].map((at) =>
            painted(button(at, themeColoursNames.actionShadeIn), "backgroundColor"),
          ),
        );
        expect(light, "the lighter shade in each scheme").not.toBe(dark);
        return Promise.all(
          [0, 1].map((at) => painted(button(at, themeColoursNames.actionIn), "backgroundColor")),
        );
      };

      const before = await follows();
      await caption(
        browser,
        title,
        "変える前：action は accent の上の色。明るい画面で teal、暗い画面で grape になる。隣は同じ色の 3 番目。",
        still,
      );
      await section.getByRole("button", { name: themeColoursNames.otherAccent }).click();
      await expect.poll(async () => (await follows())[0]).not.toBe(before[0]);
      expect((await follows())[1]).not.toBe(before[1]);
      await caption(
        browser,
        title,
        "変えた後：accent だけを変えた。action も、明るい画面で orange、暗い画面で violet になる。",
        still,
      );
      await section.getByRole("button", { name: themeColoursNames.otherAccent }).click();
      await expect.poll(async () => (await follows())[0]).toBe(before[0]);
    },
  );
});
