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
    "an inner provider gives accent other palettes, and action, two virtual colours over it, follows; one that puts teal and grape in each other's place leaves their colours as they are",
    { tags: ["rule:theme-colour-keys"] },
    async ({ browser, hydrated }) => {
      const title = "仮想の色の上の仮想の色";
      await focusOn(browser, themeColoursId, title);
      const section = sectionOf(playwrightPage(hydrated));
      const inScheme = (scheme: string, name: (scheme: string) => string) =>
        section
          .getByRole("group", { name: themeColoursNames.island(scheme) })
          .getByRole("button", { name: name(scheme), exact: true });
      const schemes = ["light", "dark"] as const;
      const paintedAs = (name: (scheme: string) => string) =>
        Promise.all(
          schemes.flatMap((scheme) =>
            (["backgroundColor", "color"] as const).map((property) =>
              painted(inScheme(scheme, name), property),
            ),
          ),
        );
      const parts = schemes.map((scheme) => inScheme(scheme, themeColoursNames.actionIn));
      const inside = (name: string) => section.getByRole("button", { name, exact: true });
      const layers = {
        image: "theme-colours-layers",
        parts: [inside(themeColoursNames.accentInside), inside(themeColoursNames.actionInside)],
      };
      const paintedInside = () =>
        Promise.all(layers.parts.map((part) => painted(part, "backgroundColor")));
      const swap = { image: "theme-colours-swap", parts };
      const press = (name: string) => section.getByRole("button", { name }).click();

      const first = await paintedAs(themeColoursNames.paletteIn);
      expect(await paintedAs(themeColoursNames.actionIn)).toEqual(first);
      const [accentBefore, actionBefore] = await paintedInside();
      expect(actionBefore).toBe(accentBefore);
      await caption(
        browser,
        title,
        "変える前：action は accent の 2 つ上の色。どちらも teal になる。",
        layers,
      );
      await press(themeColoursNames.otherAccent);
      await expect.poll(() => paintedAs(themeColoursNames.paletteIn)).not.toEqual(first);
      await expect
        .poll(() => paintedAs(themeColoursNames.actionIn))
        .toEqual(await paintedAs(themeColoursNames.paletteIn));
      const [accentAfter, actionAfter] = await paintedInside();
      expect(accentAfter).not.toBe(accentBefore);
      expect(actionAfter).toBe(accentAfter);
      await caption(
        browser,
        title,
        "変えた後：内側のテーマで accent だけを変えた。action も orange になる。",
        layers,
      );

      await press(themeColoursNames.otherAccent);
      await expect.poll(() => paintedAs(themeColoursNames.actionIn)).toEqual(first);
      await caption(browser, title, "入れ替える前：teal と grape で塗られている。", swap);
      await press(themeColoursNames.swap);
      await expect
        .poll(() =>
          section
            .getByRole("button", { name: themeColoursNames.swap })
            .getAttribute("aria-pressed"),
        )
        .toBe("true");
      await caption(
        browser,
        title,
        "入れ替えた後：teal と grape を互いの上に置いた。輪になるので使わず、元の色のまま塗る。",
        swap,
      );
      expect(await paintedAs(themeColoursNames.actionIn)).toEqual(first);
    },
  );
});
