import { expect, inject, test } from "vite-plus/test";
import { playgroundColorSchemeKey } from "#/src/sections/color-scheme-setups.ts";
import { colorSchemeToggleName } from "#/src/sections/color-scheme-toggle-setups.ts";
import { holdTheCircleAt, middleOf } from "#/tests/support/growing-circle.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { consoleProblemsSinceLastAsked } from "#/tests/support/opening.ts";
import { inEveryEngine, openPage } from "#/tests/support/playground.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

const url = urlOfSections(inject("playgroundUrl"), "../src/sections/ColorSchemeToggleSection.tsx");

inEveryEngine((browser) => {
  test("a tap on the button while the circle grows counts on a touch screen", async () => {
    const { page, close } = await openPage(browser(), url, {
      hasTouch: true,
      viewport: { width: 390, height: 844 },
      colorScheme: "light",
    });
    try {
      const button = inSection(page, "color-scheme-toggle").getByRole("button", {
        name: colorSchemeToggleName,
        exact: true,
      });
      const isPressed = () => button.getAttribute("aria-pressed");
      await button.scrollIntoViewIfNeeded();
      const { x, y } = await middleOf(button);
      await page.touchscreen.tap(x, y);
      await expect.poll(() => page.evaluate(holdTheCircleAt, 0.4), { interval: 10 }).toBe(true);
      expect(await isPressed()).toBe("true");
      await page.touchscreen.tap(x, y);
      await expect.poll(isPressed).toBe("false");
      expect(
        await page.evaluate((key) => localStorage.getItem(key), playgroundColorSchemeKey),
      ).toBe("light");
      expect(consoleProblemsSinceLastAsked(), "errors and warnings of the page").toEqual([]);
    } finally {
      await close();
    }
  });
});
