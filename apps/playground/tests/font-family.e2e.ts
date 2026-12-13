import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { themeNames } from "#/src/sections/theme-setups.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { styleThroughTheNumber } from "#/tests/support/targets.ts";

const builtStylesheet = readFileSync(
  join(import.meta.dirname, "../../../packages/core/dist/styles.css"),
  "utf8",
);
const appFont = "Palatino, serif";
const appLayers = "@layer theme, base, components, utilities;";
const onTheRoot = `html,:host{font-family:${appFont}}`;
const origin = "http://font-layer.test";

type Placement = { before?: string; after?: string; wins: "the app" | "the library" };

const placements: [label: string, placement: Placement][] = [
  ["an unlayered rule on <html>", { before: onTheRoot, wins: "the app" }],
  [
    "a rule on <html> in the app's utilities layer, declared after the library's stylesheet",
    { after: `@layer utilities{${onTheRoot}}`, wins: "the app" },
  ],
  [
    "a rule on <html> in the app's components layer, declared after the library's stylesheet",
    { after: `@layer components{${onTheRoot}}`, wins: "the app" },
  ],
  [
    "a rule on <html> in the app's base layer, declared after the library's stylesheet",
    { after: `${appLayers}@layer base{${onTheRoot}}`, wins: "the library" },
  ],
  [
    "a rule on <html> in the app's base layer, declared before the library's stylesheet",
    { before: `${appLayers}@layer base{${onTheRoot}}`, wins: "the library" },
  ],
  [
    "a rule on <body> in the app's base layer, declared before the library's stylesheet",
    { before: `${appLayers}@layer base{body{font-family:${appFont}}}`, wins: "the app" },
  ],
];

function pageWith({ before = "", after = "" }: Placement): string {
  return `<!doctype html><html><head><style>${before}</style><style>${builtStylesheet}</style><style>${after}</style></head><body><p>text</p></body></html>`;
}

function browserFont(): string {
  const probe = document.createElement("div");
  probe.style.fontFamily = "initial";
  document.body.append(probe);
  const own = getComputedStyle(probe).fontFamily;
  probe.remove();
  return own;
}

function bodyFont(): string {
  return getComputedStyle(document.body).fontFamily;
}

function fontsInWrittenPage({ app }: { app: string }): {
  text: string;
  app: string;
  library: string;
} {
  const fontAs = (written: string) => {
    const probe = document.createElement("div");
    probe.style.fontFamily = written;
    document.body.append(probe);
    const font = getComputedStyle(probe).fontFamily;
    probe.remove();
    return font;
  };
  const text = document.querySelector("p");
  return {
    text: text === null ? "" : getComputedStyle(text).fontFamily,
    app: fontAs(app),
    library: fontAs(
      getComputedStyle(document.documentElement).getPropertyValue("--osechi-font-family"),
    ),
  };
}

async function openWrittenPage(browser: Browser, html: string): Promise<void> {
  await browser.route(`${origin}/**`, (route) =>
    route.fulfill({ contentType: "text/html", body: html }),
  );
  await browser.goto(origin, { waitUntil: "load" });
}

describe("the page font", { tags: ["ported"] }, () => {
  test(
    "with scripts on, the page's text, a Button and a TextInput take the --osechi-font-family token's default and not the browser's own font, and the provider's fontFamily reaches only what its selector names",
    { tags: ["rule:page-text-takes-osechi-font-family"] },
    async ({ browser, expectedLiteral, styleOf }) => {
      const fonts = {
        body: await browser.evaluate(bodyFont),
        button: await styleThroughTheNumber(
          browser,
          browser.locator('[data-testid="default"]'),
          "font-family",
        ),
        textInput: await styleThroughTheNumber(
          browser,
          browser.locator("input").first(),
          "font-family",
        ),
        untouched: await styleOf({ text: themeNames.untouched }, "font-family"),
        themed: await styleOf({ text: themeNames.themed }, "font-family"),
        browsersOwn: await browser.evaluate(browserFont),
      };

      expect(fonts.body).toBe(expectedLiteral("--osechi-font-family"));
      expect(fonts.body).not.toBe(fonts.browsersOwn);
      expect({
        button: fonts.button,
        textInput: fonts.textInput,
        untouched: fonts.untouched,
      }).toEqual({ button: fonts.body, textInput: fonts.body, untouched: fonts.body });
      expect(fonts.themed).toBe(expectedLiteral("themedFontFamily"));
    },
  );

  for (const [label, placement] of placements) {
    test(`with the built stylesheet alone, ${label} gives the page's text the font of the app or the library as the README says`, async ({
      browser,
    }) => {
      await openWrittenPage(browser, pageWith(placement));
      const fonts = await browser.evaluate(fontsInWrittenPage, { app: appFont });

      expect(fonts.app).not.toBe(fonts.library);
      expect(fonts.text).toBe(placement.wins === "the app" ? fonts.app : fonts.library);
    });
  }
});
