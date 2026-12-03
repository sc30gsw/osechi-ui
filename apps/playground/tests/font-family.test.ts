import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, inject, test } from "vite-plus/test";
import { themeNames } from "#/src/sections/theme-setups.ts";
import { computed, inEveryEngine, openPage, scriptModes } from "#/tests/support/playground.ts";

const url = inject("playgroundUrl");
const builtStylesheet = readFileSync(
  join(import.meta.dirname, "../../../packages/core/dist/styles.css"),
  "utf8",
);
const appFont = "Palatino, serif";
const appLayers = "@layer theme, base, components, utilities;";
const onTheRoot = `html,:host{font-family:${appFont}}`;

type Placement = { before?: string; after?: string; wins: "the app" | "the library" };

const placements: [label: string, placement: Placement][] = [
  ["an unlayered rule on <html>", { before: onTheRoot, wins: "the app" }],
  [
    "a rule on <html> in a layer the app declares after the library's stylesheet",
    { after: `${appLayers}@layer base{${onTheRoot}}`, wins: "the app" },
  ],
  [
    "a rule on <html> in a layer the app declares before the library's stylesheet",
    { before: `${appLayers}@layer base{${onTheRoot}}`, wins: "the library" },
  ],
  [
    "the same layers, with ui-sdk and solix listed first in the app's order statement",
    {
      before: `@layer ui-sdk, solix, theme, base, components, utilities;@layer base{${onTheRoot}}`,
      wins: "the app",
    },
  ],
  [
    "a rule on <body> in a layer the app declares before the library's stylesheet",
    { before: `${appLayers}@layer base{body{font-family:${appFont}}}`, wins: "the app" },
  ],
];

function pageWith({ before = "", after = "" }: Placement): string {
  return `<!doctype html><html><head><style>${before}</style><style>${builtStylesheet}</style><style>${after}</style></head><body><p>text</p></body></html>`;
}

inEveryEngine((browser) => {
  test.each(scriptModes)(
    "with scripts %s, the page's text, a Button and a TextInput take the --solix-font-family token's default and not the browser's own font, and the provider's fontFamily reaches only what its selector names",
    { tags: ["rule:page-text-takes-solix-font-family"] },
    async (_, javaScriptEnabled) => {
      const { page, expected, close } = await openPage(
        browser(),
        url,
        { javaScriptEnabled },
        { sentinels: false },
      );
      const fontOf = (locator: Parameters<typeof computed>[0]) => computed(locator, "font-family");
      const fonts = {
        body: await fontOf(page.locator("body")),
        button: await fontOf(page.getByTestId("default")),
        textInput: await fontOf(page.getByRole("textbox").first()),
        untouched: await fontOf(page.getByText(themeNames.untouched, { exact: true })),
        themed: await fontOf(page.getByText(themeNames.themed, { exact: true })),
        browsersOwn: await page.evaluate(() => {
          const probe = document.createElement("div");
          probe.style.fontFamily = "initial";
          document.body.append(probe);
          const own = getComputedStyle(probe).fontFamily;
          probe.remove();
          return own;
        }),
      };
      await close();

      expect(fonts.body).toBe(expected("--solix-font-family"));
      expect(fonts.body).not.toBe(fonts.browsersOwn);
      expect({
        button: fonts.button,
        textInput: fonts.textInput,
        untouched: fonts.untouched,
      }).toEqual({ button: fonts.body, textInput: fonts.body, untouched: fonts.body });
      expect(fonts.themed).toBe(expected("themedFontFamily"));
    },
  );

  test.each(placements)(
    "with the built stylesheet alone, %s gives the page's text the font of the app or the library as the README says",
    async (_, placement) => {
      const page = await browser().newPage();
      await page.setContent(pageWith(placement));
      const fonts = await page.evaluate(
        ({ app }) => {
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
              getComputedStyle(document.documentElement).getPropertyValue("--solix-font-family"),
            ),
          };
        },
        { app: appFont },
      );
      await page.close();

      expect(fonts.app).not.toBe(fonts.library);
      expect(fonts.text).toBe(placement.wins === "the app" ? fonts.app : fonts.library);
    },
  );
});
