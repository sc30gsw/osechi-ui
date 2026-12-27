import type { Locator, Page } from "playwright";
import { describe, expect, inject, test } from "vite-plus/test";
import {
  sizeRadiusMotionNames,
  sizeRadiusMotionValues,
} from "#/src/sections/size-radius-motion-setups.ts";
import { computed, inEveryEngine, openPage, scriptModes } from "#/tests/support/playground.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

const url = urlOfSections(inject("playgroundUrl"), "../src/sections/SizeRadiusMotionSection.tsx");
const widths = [
  ["narrow", 414, "2.5rem"],
  ["from md", 1024, "2.25rem"],
] as const;

function button(page: Page, name: string): Locator {
  return page.getByRole("button", { name, exact: true });
}

inEveryEngine((browser) => {
  describe.each(scriptModes)(
    "the Size, radius and motion section, with scripts %s",
    (_, scripts) => {
      test.each(widths)(
        "%s, a Button is the control height the width gives, a theme's defaultRadius rounds the Buttons under its provider and a radius prop wins, and the panel is shown",
        async (_, width, height) => {
          const { page, expected, close } = await openPage(
            browser(),
            url,
            { javaScriptEnabled: scripts, viewport: { width, height: 720 } },
            { sentinels: false },
          );
          try {
            const style = (name: string, property: string) =>
              computed(button(page, name), property);
            const rem = await page.evaluate(() =>
              Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
            );

            expect(await style(sizeRadiusMotionNames.height, "height")).toBe(
              `${Number.parseFloat(height) * rem}px`,
            );
            expect(await style(sizeRadiusMotionNames.themedRadius, "border-top-left-radius")).toBe(
              expected(`--osechi-radius-${sizeRadiusMotionValues.defaultRadius}`),
            );
            expect(await style(sizeRadiusMotionNames.ownRadius, "border-top-left-radius")).toBe(
              expected(`--osechi-radius-${sizeRadiusMotionValues.ownRadius}`),
            );
            expect(await style(sizeRadiusMotionNames.height, "border-top-left-radius")).toBe(
              expected("--osechi-radius-3xl"),
            );
            await expect
              .poll(() => page.getByText(sizeRadiusMotionNames.panel, { exact: true }).isVisible())
              .toBe(true);
            expect(await page.locator(sizeRadiusMotionValues.href).count()).toBe(1);
          } finally {
            await close();
          }
        },
      );
    },
  );
});
