import { afterAll, beforeAll, describe, expect, inject, test } from "vite-plus/test";
import { baseKey, stylePropClass } from "../../../packages/core/src/style-prop-table";
import { inEveryEngine, openPage, type OpenPage } from "#/tests/support/playground.ts";
import {
  account,
  displayedByTheApp,
  held,
  optional,
  panelOf,
  stateOf,
  tabNames,
} from "#/tests/support/tabs.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

const url = urlOfSections(inject("playgroundUrl"), "../src/sections/TabsSection.tsx");
const { overview, members } = tabNames.account;
const { kept, styled, classed } = tabNames.held;

inEveryEngine((browser) => {
  describe("Tabs before any script runs", () => {
    let onPage: OpenPage;

    beforeAll(async () => {
      onPage = await openPage(browser(), url, { javaScriptEnabled: false });
    });

    afterAll(async () => {
      await onPage.close();
    });

    test(
      "arrive with the default tab selected, its panel shown and every other panel hidden, by the library's own stylesheet, a panel that a style prop, the consumer's style or the consumer's class gives a display included",
      { tags: ["rule:library-stylesheet-first-orders"] },
      async () => {
        const { page } = onPage;

        expect(await stateOf(page, account)).toEqual({
          selected: overview,
          focused: null,
          shown: [panelOf(overview)],
          tabStops: [overview],
        });
        expect(await stateOf(page, optional)).toMatchObject({
          selected: null,
          focused: null,
          shown: [],
        });
        expect(await page.getByText(panelOf(members)).getAttribute("class")).toContain(
          stylePropClass("display", baseKey),
        );
        expect(await stateOf(page, held)).toMatchObject({ shown: [panelOf(kept)] });
        expect(await page.getByText(panelOf(styled)).getAttribute("style")).toBe(
          displayedByTheApp.style,
        );
        expect(await page.getByText(panelOf(classed)).getAttribute("class")).toContain(
          displayedByTheApp.class,
        );
      },
    );
  });
});
