import { type Browser, describe } from "@e2e-dev/web";
import { expect, type Locator } from "e2e";
import {
  ownPaletteOf,
  type Palette,
  palettes,
  paletteToken,
  primaryPalette,
} from "../../../packages/core/src/color-table.ts";
import {
  library,
  builtRootPart,
  builtStableClass,
  themeModule,
} from "../../../packages/core/tests/built-library.ts";
import { nestedThemeNames, nestedThemes } from "#/src/sections/theme-setups.ts";
import { located, test } from "#/tests/support/e2e-playground.ts";
import { lookProperties } from "#/tests/support/look-properties.ts";
import { evaluateThroughTheNumber, styleThroughTheNumber } from "#/tests/support/targets.ts";

type Inspection = {
  tagName: string;
  styles: Record<string, string>;
  colour: string;
};

function inspectNumbered(request: string[]): Inspection {
  const [attribute, number, ...values] = request;
  const find = (root: Document | ShadowRoot): Element | null => {
    const here = root.querySelector(`[${attribute}="${number}"]`);
    if (here !== null) return here;
    for (const element of root.querySelectorAll("*")) {
      const inside = element.shadowRoot === null ? null : find(element.shadowRoot);
      if (inside !== null) return inside;
    }
    return null;
  };
  const found = find(document);
  if (found === null) throw new Error(`no element carries ${attribute}="${number}".`);
  const token = values.find((value) => value.startsWith("colour:"))?.slice("colour:".length);
  const properties = values.filter((value) => !value.startsWith("colour:"));
  const styles = Object.fromEntries(
    properties.map((property) => [property, getComputedStyle(found).getPropertyValue(property)]),
  );
  let colour = "";
  if (token !== undefined) {
    const probe = document.createElement("span");
    probe.style.color = `var(${token})`;
    found.append(probe);
    colour = getComputedStyle(probe).color;
    probe.remove();
  }
  return { tagName: found.tagName, styles, colour };
}

function writePrimaryOverride(text: string): null {
  const style = document.createElement("style");
  style.nonce = document.querySelector<HTMLElement>("[nonce]")?.nonce ?? "";
  style.id = "primary-override";
  style.textContent = text;
  document.head.append(style);
  return null;
}

function removePrimaryOverride(): null {
  document.getElementById("primary-override")?.remove();
  return null;
}

async function lookOf(browser: Browser, target: Locator): Promise<Record<string, string>> {
  return (await evaluateThroughTheNumber(browser, target, inspectNumbered, lookProperties)).styles;
}

describe("a Button", { tags: ["ported"] }, () => {
  test("a <button> named exactly Default is on the page and has the library's background, text colour and height", async ({
    browser,
    expected,
    screen,
  }) => {
    const button = located(screen, { role: "button", name: "Default" });

    expect((await evaluateThroughTheNumber(browser, button, inspectNumbered)).tagName).toBe(
      "BUTTON",
    );
    expect(await styleThroughTheNumber(browser, button, "background-color")).toBe(
      expected(paletteToken(primaryPalette, "6")),
    );
    expect(await styleThroughTheNumber(browser, button, "color")).toBe(
      expected(paletteToken(primaryPalette, "contrast")),
    );
    expect(await styleThroughTheNumber(browser, button, "height")).toBe(
      expected("--osechi-control-height-sm"),
    );
  });

  test(
    "a consumer's plain class beats the library default it targets, and nothing else",
    { tags: ["rule:consumer-needs-stylex-build"] },
    async ({ browser, expected }) => {
      const overridden = browser.locator('[data-testid="overridden"]');

      expect(await styleThroughTheNumber(browser, overridden, "background-color")).toBe(
        expected("danger"),
      );
      expect(await styleThroughTheNumber(browser, overridden, "color")).toBe(
        expected(paletteToken(primaryPalette, "contrast")),
      );
      expect(await styleThroughTheNumber(browser, overridden, "height")).toBe(
        expected("--osechi-control-height-sm"),
      );
      expect(await styleThroughTheNumber(browser, overridden, "border-top-left-radius")).toBe(
        expected("--osechi-radius-3xl"),
      );
    },
  );

  test(
    "a theme's primaryColor re-themes the Button, its hover and its light variant, the selected tab, the open disclosure, the focused text input and the focus ring",
    { tags: ["rule:palettes-shades-const-lists"] },
    async ({ browser, expected, screen }) => {
      const other = palettes.find((palette) => palette !== primaryPalette) ?? primaryPalette;
      const shade = (name: Parameters<typeof paletteToken>[1]) =>
        expected(paletteToken(other, name));
      const rule = themeModule.themeStyleSheet(
        library.createTheme({ primaryColor: other }),
        ":root",
      );
      await browser.evaluate(writePrimaryOverride, rule ?? "");
      const button = browser.locator('[data-testid="default"]');
      const light = browser.locator('[data-testid="light"]');
      const selectedTab = browser.locator('[role="tab"][aria-selected="true"]').first();
      const summary = browser.locator('xpath=//summary[contains(., "Toggle")]');
      const email = located(screen, { role: "textbox", name: "Email" });

      try {
        await expect
          .poll(() => styleThroughTheNumber(browser, button, "background-color"))
          .toBe(shade("6"));
        expect(await styleThroughTheNumber(browser, button, "outline-color")).toBe(shade("6"));
        await expect
          .poll(() => styleThroughTheNumber(browser, light, "background-color"))
          .toBe(shade("1"));
        await expect
          .poll(() => styleThroughTheNumber(browser, selectedTab, "border-bottom-color"))
          .toBe(shade("6"));
        await expect
          .poll(() => styleThroughTheNumber(browser, selectedTab, "color"))
          .toBe(shade("9"));
        await button.hover();
        await expect
          .poll(() => styleThroughTheNumber(browser, button, "background-color"))
          .toBe(shade("7"));
        await summary.click();
        await expect
          .poll(() => styleThroughTheNumber(browser, summary, "background-color"))
          .toBe(shade("6"));
        await summary.click();
        await email.focus();
        await browser.keyboard.press("ArrowRight");
        await expect
          .poll(() => styleThroughTheNumber(browser, email, "border-top-color"))
          .toBe(shade("6"));
      } finally {
        await browser.evaluate(removePrimaryOverride);
        await browser.locator("h1, h2, h3").first().hover();
      }
    },
  );

  for (const [name, nearest, outer] of [
    [nestedThemeNames.outerIsland, nestedThemes.outer, nestedThemes.inner],
    [nestedThemeNames.innerScope, nestedThemes.inner, nestedThemes.outer],
    [nestedThemeNames.innerIsland, nestedThemes.inner, nestedThemes.outer],
  ] as const) {
    test(`the nearest provider's primaryColor paints ${name}, in that element's own scheme, under an outer provider whose selector is an id`, async ({
      browser,
      screen,
    }) => {
      const button = located(screen, { role: "button", name });
      const paletteHere = async (primaryColor: Palette) =>
        (
          await evaluateThroughTheNumber(browser, button, inspectNumbered, [
            `colour:${paletteToken(ownPaletteOf(primaryColor), "6")}`,
          ])
        ).colour;
      const wanted = await paletteHere(nearest.primaryColor);

      expect(wanted).not.toBe(await paletteHere(outer.primaryColor));
      expect(await styleThroughTheNumber(browser, button, "background-color")).toBe(wanted);
    });
  }

  test("a consumer's rule for the class that classes.root names beats the library's style it targets, and nothing else", async ({
    browser,
    expected,
    screen,
  }) => {
    const button = located(screen, { role: "button", name: "Class from classes.root" });

    expect(await styleThroughTheNumber(browser, button, "background-color")).toBe(
      expected("danger"),
    );
    expect(await styleThroughTheNumber(browser, button, "color")).toBe(
      expected(paletteToken(primaryPalette, "contrast")),
    );
    expect(await styleThroughTheNumber(browser, button, "height")).toBe(
      expected("--osechi-control-height-sm"),
    );
  });

  test("unstyled leaves a button that looks like a button the library does not style, and keeps the stable class", async ({
    browser,
    screen,
  }) => {
    const button = located(screen, { role: "button", name: "Unstyled" });

    expect(
      await lookOf(browser, button),
      "packages/core/src/parts.ts: with unstyled, leave out the library's classes, so the Unstyled button looks like the Plain button the library does not style, in every property lookOf reads",
    ).toEqual(await lookOf(browser, located(screen, { role: "button", name: "Plain button" })));
    expect((await button.getAttribute("class"))?.split(/\s+/)).toContain(
      builtStableClass("Button", builtRootPart),
    );
  });
});
