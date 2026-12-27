import type { Page } from "playwright";
import { describe, expect, inject, test } from "vite-plus/test";
import { collapseNames, collapseValues } from "#/src/sections/collapse-setups.ts";
import { inEveryEngine, openPage, scriptModes } from "#/tests/support/playground.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

const url = urlOfSections(inject("playgroundUrl"), "../src/sections/CollapseSection.tsx");

function shown(page: Page, name: string) {
  return page.getByText(name, { exact: true }).isVisible();
}

inEveryEngine((browser) => {
  describe.each(scriptModes)("the Collapse section, with scripts %s", (_, scripts) => {
    test("every Collapse shows its content expanded, and the section has its link", async () => {
      const { page, close } = await openPage(browser(), url, { javaScriptEnabled: scripts });
      try {
        for (const name of [
          collapseNames.vertical,
          collapseNames.horizontal,
          collapseNames.unmounted,
          collapseNames.displayNone,
        ]) {
          expect(await shown(page, name), name).toBe(true);
        }
        const vertical = page.getByText(collapseNames.vertical, { exact: true });
        expect(
          await vertical.evaluate((node) => node.parentElement?.getBoundingClientRect().height),
        ).toBe(collapseValues.contentSize);
        expect(await page.locator(collapseValues.href).count()).toBe(1);
      } finally {
        await close();
      }
    });
  });
});
