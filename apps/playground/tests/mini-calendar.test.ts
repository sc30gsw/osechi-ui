import { expect, inject, test } from "vite-plus/test";
import { miniCalendarNames, miniCalendarSectionId } from "#/src/sections/mini-calendar-setups.ts";
import { consoleProblemsSinceLastAsked, opened } from "#/tests/support/opening.ts";
import { inEveryEngine } from "#/tests/support/playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

const url = urlOfSections(inject("playgroundUrl"), "../src/sections/MiniCalendarSection.tsx");

inEveryEngine((browser) => {
  test("a limit and a chosen day given as a Date are read by the reader's clock after hydration, where the first day is the server's", async () => {
    const context = await browser().newContext({ timezoneId: "Asia/Tokyo" });
    try {
      const page = await context.newPage();
      await page.clock.setFixedTime("2026-02-27T16:00:00Z");
      await opened(page, url, "hydrated");
      const calendar = inSection(page, miniCalendarSectionId).getByRole("group", {
        name: miniCalendarNames.past,
      });
      const days = calendar.locator("[aria-pressed]");

      await expect
        .poll(() => days.and(page.locator(":disabled")).allTextContents())
        .toEqual(["Mar 1", "Mar 2", "Mar 3", "Mar 4"]);
      expect(await days.and(page.locator('[aria-pressed="true"]')).allTextContents()).toEqual([
        "Feb 28",
      ]);
      expect(consoleProblemsSinceLastAsked(), "errors and warnings of the page").toEqual([]);
    } finally {
      await context.close();
    }
  });

  test("the server renders its own today as the first day, and after hydration the reader's today takes its place and turns", async () => {
    const context = await browser().newContext({ timezoneId: "Asia/Tokyo" });
    try {
      const page = await context.newPage();
      await page.clock.setFixedTime("2031-07-30T16:00:00Z");
      const html = await (await fetch(url)).text();
      await opened(page, url, "hydrated");
      const calendar = inSection(page, miniCalendarSectionId).getByRole("group", {
        name: miniCalendarNames.today,
      });
      const first = () => calendar.locator("[aria-pressed]").first().getAttribute("aria-label");

      expect(html, "the server's markup").not.toContain("2031-07-31");
      await expect.poll(first).toBe("Jul 31, 31 July 2031");
      await expect
        .poll(() => calendar.locator('[aria-current="date"]').allTextContents())
        .toEqual(["Jul 31"]);
      await calendar.getByRole("button", { name: "Next" }).click();
      await expect.poll(first).toBe("Aug 7, 7 August 2031");
      expect(consoleProblemsSinceLastAsked(), "errors and warnings of the page").toEqual([]);
    } finally {
      await context.close();
    }
  });
});
