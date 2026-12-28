import { expect, inject, test } from "vite-plus/test";
import { monthSectionId, plainMonth } from "#/src/sections/month-setups.ts";
import { opened } from "#/tests/support/opening.ts";
import { inEveryEngine } from "#/tests/support/playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

const url = urlOfSections(inject("playgroundUrl"), "../src/sections/MonthSection.tsx");

inEveryEngine((browser) => {
  test("the server puts the first day of the month's table in the tab order, whatever its clock says", async () => {
    const context = await browser().newContext({ javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      await opened(page, url, "load");
      const stops = inSection(page, monthSectionId).locator('table [tabindex="0"]');

      expect(await stops.count()).toBe(1);
      expect(await stops.getAttribute("aria-label")).toBe(plainMonth.tabStop);
    } finally {
      await context.close();
    }
  });

  test("hydration moves the tab stop to the reader's today, and midnight moves it on", async () => {
    const context = await browser().newContext({ timezoneId: "Asia/Tokyo" });
    try {
      const page = await context.newPage();
      await page.clock.install({ time: "2026-01-19T14:59:00Z" });
      await opened(page, url, "hydrated");
      const table = inSection(page, monthSectionId).locator("table");
      const found = async () => ({
        stops: await table
          .locator('[tabindex="0"]')
          .evaluateAll((days) => days.map((day) => day.getAttribute("aria-label"))),
        today: await table
          .locator('[data-today][aria-current="date"]')
          .evaluateAll((days) => days.map((day) => day.getAttribute("aria-label"))),
      });
      const only = (label: string) => ({ stops: [label], today: [label] });
      await expect.poll(found).toEqual(only("19 January 2026"));

      await page.clock.runFor(60_000);
      await expect.poll(found).toEqual(only("20 January 2026"));
    } finally {
      await context.close();
    }
  });
});
