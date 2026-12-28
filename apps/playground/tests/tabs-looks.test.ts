import type { Locator, Page } from "playwright";
import { describe, expect, inject, test } from "vite-plus/test";
import { contrastShade, paletteToken } from "../../../packages/core/src/color-table.ts";
import {
  endTabList,
  grownList,
  tabsLooksNames,
  tabsLooksValues,
} from "#/src/sections/tabs-looks-setups.ts";
import { computed, inEveryEngine, openPage, scriptModes } from "#/tests/support/playground.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

const url = urlOfSections(inject("playgroundUrl"), "../src/sections/TabsLooksSection.tsx");
const white = "rgb(255, 255, 255)";

function list(page: Page, name: string): Locator {
  return page.getByRole("tablist", { name, exact: true });
}

function firstTab(page: Page, name: string): Locator {
  return list(page, name).getByRole("tab").first();
}

inEveryEngine((browser) => {
  describe.each(scriptModes)("the Tabs looks section, with scripts %s", (_, scripts) => {
    test("each variant, placement and colour draws its own look, a tab's own colour wins with its own text on a pill, a grown list shares its width, a centred one centres its tabs, a third tab sits at the end of its list, and each tab shows its sections before and after its label", async () => {
      const { page, expected, close } = await openPage(
        browser(),
        url,
        { javaScriptEnabled: scripts },
        { sentinels: false },
      );
      try {
        const style = (name: string, property: string) => computed(firstTab(page, name), property);

        expect(await list(page, "Outline variant").getAttribute("data-variant")).toBe("outline");
        expect(await style("Default variant", "border-bottom-width")).toBe("2px");
        expect(await style("Outline variant", "border-top-left-radius")).toBe(
          expected(`--osechi-radius-${tabsLooksValues.radius}`),
        );
        expect(await style("Pills in yellow", "background-color")).toBe(
          expected(paletteToken(tabsLooksValues.color, "6")),
        );
        expect(await style("Pills in yellow with white text", "color")).toBe(white);
        expect(await style("Pills in yellow", "color")).not.toBe(white);
        expect(await style("Inverted", "border-top-width")).toBe("2px");
        expect(await style("Vertical on the left", "border-left-width")).toBe("2px");
        expect(await style("Vertical on the right", "border-right-width")).toBe("2px");
        expect(
          await computed(list(page, "Vertical on the right").locator(".."), "flex-direction"),
        ).toBe("row-reverse");
        expect(await style("A tab in red", "border-bottom-color")).toBe(
          expected(paletteToken(tabsLooksValues.tabColor, "6")),
        );
        expect(await style("Pills in yellow with a tab in green", "background-color")).toBe(
          expected(paletteToken(tabsLooksValues.pillTabColor, "6")),
        );
        expect(await style("Pills in yellow with a tab in green", "color")).toBe(
          expected(paletteToken(tabsLooksValues.pillTabColor, contrastShade)),
        );
        expect(await style(grownList, "flex-grow")).toBe("1");
        const endOf = (part: Locator) =>
          part.evaluate((node) => node.getBoundingClientRect().right);
        expect(await endOf(list(page, endTabList).getByRole("tab").last())).toBeCloseTo(
          await endOf(list(page, endTabList)),
          0,
        );
        expect(await computed(list(page, "Centred"), "justify-content")).toBe(
          tabsLooksValues.justify,
        );
        expect(
          await firstTab(page, "Default variant")
            .locator("[data-position]")
            .evaluateAll((sections) =>
              sections.map((section) => [
                section.getAttribute("data-position"),
                section.textContent,
              ]),
            ),
        ).toEqual([
          ["left", tabsLooksNames.left],
          ["right", tabsLooksNames.right],
        ]);
        expect(await page.locator(tabsLooksValues.href).count()).toBe(1);
      } finally {
        await close();
      }
    });
  });
});
