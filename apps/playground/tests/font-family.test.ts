import { expect, inject, test } from "vite-plus/test";
import { themeNames } from "#/src/sections/theme-setups.ts";
import { computed, inEveryEngine, openPage } from "#/tests/support/playground.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

const url = urlOfSections(
  inject("playgroundUrl"),
  "../src/sections/ButtonSection.tsx",
  "../src/sections/TextInputSection.tsx",
  "../src/sections/ThemeSection.tsx",
);

inEveryEngine((browser) => {
  test(
    "with scripts off, the library leaves the page's text in the browser's own font, a Button and a TextInput take the --osechi-font-family token's default, and the provider's fontFamily reaches the Button under its selector and not the text beside it",
    { tags: ["rule:library-text-takes-osechi-font-family"] },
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
        themedButton: await fontOf(page.getByText(themeNames.themedButton, { exact: true })),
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

      expect(fonts.body).toBe(fonts.browsersOwn);
      expect(fonts.body).not.toBe(expected("--osechi-font-family"));
      expect({
        button: fonts.button,
        textInput: fonts.textInput,
        untouched: fonts.untouched,
        themed: fonts.themed,
        themedButton: fonts.themedButton,
      }).toEqual({
        button: expected("--osechi-font-family"),
        textInput: expected("--osechi-font-family"),
        untouched: fonts.body,
        themed: fonts.body,
        themedButton: expected("themedFontFamily"),
      });
    },
  );
});
