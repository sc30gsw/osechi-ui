import { expect, inject, test } from "vite-plus/test";
import { dateListNames, dateLists, dateListsSectionId } from "#/src/sections/date-lists-setups.ts";
import { opened } from "#/tests/support/opening.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { inEveryEngine } from "#/tests/support/playground.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

const url = urlOfSections(inject("playgroundUrl"), "../src/sections/DateListsSection.tsx");

inEveryEngine((browser) => {
  async function tabStops(javaScriptEnabled: boolean) {
    const context = await browser().newContext({ timezoneId: "Asia/Tokyo", javaScriptEnabled });
    try {
      const page = await context.newPage();
      if (javaScriptEnabled) await page.clock.setFixedTime("2026-05-31T16:00:00Z");
      await opened(page, url, javaScriptEnabled ? "hydrated" : "load");
      const read = () =>
        Promise.all(
          dateLists.map(({ component }) =>
            inSection(page, dateListsSectionId)
              .getByRole("table", { name: dateListNames[component], exact: true })
              .locator('button[tabindex="0"]')
              .allTextContents(),
          ),
        );
      if (javaScriptEnabled) await expect.poll(read).not.toEqual([["Jan"], ["Q1"], ["2020"]]);
      return await read();
    } finally {
      await context.close();
    }
  }

  test("the server puts the first control of each date list in the tab order, since it does not know the reader's day", async () => {
    expect(await tabStops(false)).toEqual([["Jan"], ["Q1"], ["2020"]]);
  });

  test("hydration moves the tab stop of each date list to the month, quarter and year of the reader's own day", async () => {
    expect(await tabStops(true)).toEqual([["Jun"], ["Q2"], ["2026"]]);
  });
});
