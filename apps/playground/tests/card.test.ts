import { describe, expect, inject, test } from "vite-plus/test";
import { edgesReached } from "#/tests/support/card-edges.ts";
import { inEveryEngine, openPage } from "#/tests/support/playground.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

const url = urlOfSections(inject("playgroundUrl"), "../src/sections/CardSection.tsx");

inEveryEngine((browser) => {
  describe.each([false, true])("a Card with scripts on: %s", (scripts) => {
    test("the first section reaches the top of the card and the last its bottom", async () => {
      const { page, close } = await openPage(browser(), url, { javaScriptEnabled: scripts });
      try {
        expect(await page.getByTestId("card-photo").evaluate(edgesReached)).toEqual([
          "top",
          "right",
          "left",
        ]);
        expect(await page.getByTestId("card-footer").evaluate(edgesReached)).toEqual([
          "right",
          "bottom",
          "left",
        ]);
      } finally {
        await close();
      }
    });
  });
});
