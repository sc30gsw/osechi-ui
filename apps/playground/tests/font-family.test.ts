import { expect, inject, test } from "vite-plus/test";
import { themeNames } from "#/src/sections/theme-setups.ts";
import { computed, inEveryEngine, openPage } from "#/tests/support/playground.ts";

const url = inject("playgroundUrl");

inEveryEngine((browser) => {
  test(
    "with scripts off, the page's text, a Button and a TextInput take the --osechi-font-family token's default and not the browser's own font, and the provider's fontFamily reaches only what its selector names",
    { tags: ["rule:page-text-takes-osechi-font-family"] },
    async () => {
      const { page, expected, close } = await openPage(
        browser(),
        url,
        { javaScriptEnabled: false },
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

      expect(fonts.body).toBe(expected("--osechi-font-family"));
      expect(fonts.body).not.toBe(fonts.browsersOwn);
      expect({
        button: fonts.button,
        textInput: fonts.textInput,
        untouched: fonts.untouched,
      }).toEqual({ button: fonts.body, textInput: fonts.body, untouched: fonts.body });
      expect(fonts.themed).toBe(expected("themedFontFamily"));
    },
  );
});
