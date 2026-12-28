import { describe, expect, inject, test } from "vite-plus/test";
import { expectTheBoxCascade, viewportHeight, viewports } from "#/tests/support/box-cascade.ts";
import { builtRootPart, builtStableClass } from "../../../packages/core/tests/built-library";
import { inEveryEngine, openPage } from "#/tests/support/playground.ts";
import { themeFunctionsPrimaryColor } from "#/src/sections/theme-setups.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

const url = urlOfSections(inject("playgroundUrl"), "../src/sections/BoxSection.tsx");
const stylesApi = urlOfSections(inject("playgroundUrl"), "../src/sections/StylesApiSection.tsx");

inEveryEngine((browser) => {
  describe.each([false, true])(
    "a Box in the Styles API section, with scripts on: %s",
    (scripts) => {
      test("writes variant, size, mod and attributes on its root, and renders the link renderRoot returns as its root", async () => {
        const { page, close } = await openPage(browser(), stylesApi, {
          javaScriptEnabled: scripts,
        });
        try {
          const written = page.getByText("Data attributes", { exact: true });
          expect(await written.getAttribute("data-variant")).toBe("outlined");
          expect(await written.getAttribute("data-size")).toBe("lg");
          expect(await written.getAttribute("data-active")).toBe("");
          expect(await written.getAttribute("data-orientation")).toBe("vertical");
          expect(await written.getAttribute("title")).toBe("From attributes");
          const link = page.getByRole("link", { name: "A link renderRoot renders" });
          expect(await link.getAttribute("href")).toBe("#styles-api");
          expect((await link.getAttribute("class"))?.split(/\s+/)).toContain(
            builtStableClass("Box", builtRootPart),
          );
        } finally {
          await close();
        }
      });

      test("puts the classes, styles, vars and style its functions give for the provider's theme on its root", async () => {
        const { page, close } = await openPage(browser(), stylesApi, {
          javaScriptEnabled: scripts,
        });
        try {
          const themed = page.getByText("Theme functions", { exact: true });
          expect((await themed.getAttribute("class"))?.split(/\s+/)).toContain("outlined");
          const style = Object.fromEntries(
            ((await themed.getAttribute("style")) ?? "")
              .split(";")
              .filter((declaration) => declaration.includes(":"))
              .map((declaration) => declaration.split(":").map((part) => part.trim())),
          );
          expect(style).toMatchObject({
            "--playground-from-styles": themeFunctionsPrimaryColor,
            "--playground-from-vars": themeFunctionsPrimaryColor,
            "--playground-from-style": themeFunctionsPrimaryColor,
            padding: "0.5rem",
          });
        } finally {
          await close();
        }
      });
    },
  );

  describe.each(viewports)("a Box %s", (_, width, fromMd) => {
    test(
      "with scripts off, ranks component default < style prop < consumer class < consumer style, lets a longhand beat its shorthand, inherits nothing, and switches at md",
      { tags: ["rule:component-takes-style-prop"] },
      async () => {
        const { page, expected, close } = await openPage(browser(), url, {
          javaScriptEnabled: false,
          reducedMotion: "reduce",
          viewport: { width, height: viewportHeight },
        });
        try {
          await expectTheBoxCascade({ page, expected, fromMd });
        } finally {
          await close();
        }
      },
    );
  });
});
