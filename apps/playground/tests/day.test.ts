import { describe, expect, inject, test } from "vite-plus/test";
import { stableClass } from "../../../packages/core/src/stable-class.ts";
import { dayDates, dayNames, daySectionId, dayTheme } from "#/src/sections/day-setups.ts";
import { opened } from "#/tests/support/opening.ts";
import { inEveryEngine, scriptModes } from "#/tests/support/playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

const url = urlOfSections(inject("playgroundUrl"), "../src/sections/DaySection.tsx");
const root = stableClass("Day", "root");

test("the server renders every Day with no mark for today, since it does not know the reader's time zone", async () => {
  const html = await (await fetch(url)).text();
  const days = html.match(new RegExp(`<(?:button|div)[^>]*\\b${root}\\b[^>]*>`, "g")) ?? [];

  expect(days.length).toBeGreaterThan(0);
  expect(days.filter((day) => /data-today|aria-current/.test(day))).toEqual([]);
});

inEveryEngine((browser) => {
  test("hydration marks the Day of the reader's own date, and no other", async () => {
    const context = await browser().newContext({ timezoneId: "Asia/Tokyo" });
    try {
      const page = await context.newPage();
      await page.clock.setFixedTime(`${dayDates.chosen}T16:00:00Z`);
      await opened(page, url, "hydrated");
      const marked = inSection(page, daySectionId).locator("[data-today]");

      await expect.poll(() => marked.count()).toBe(1);
      expect(await marked.getAttribute("aria-current")).toBe("date");
      expect(await marked.textContent()).toBe("15");
    } finally {
      await context.close();
    }
  });

  test("the mark of today moves to the next Day at the reader's midnight, in a page that stays open", async () => {
    const context = await browser().newContext({ timezoneId: "Asia/Tokyo" });
    try {
      const page = await context.newPage();
      await page.clock.install({ time: `${dayDates.chosen}T14:59:00Z` });
      await opened(page, url, "hydrated");
      const marked = inSection(page, daySectionId).locator('[data-today][aria-current="date"]');
      await expect.poll(() => marked.allTextContents()).toEqual([dayNames.chosen]);

      await page.clock.runFor(60_000);

      await expect.poll(() => marked.allTextContents()).toEqual(["15"]);
    } finally {
      await context.close();
    }
  });

  describe.each(scriptModes)("with scripts %s", (_, javaScriptEnabled) => {
    test("a Day of the dates package takes the size and the root class that the core's provider gives it", async () => {
      const context = await browser().newContext({ javaScriptEnabled });
      try {
        const page = await context.newPage();
        await opened(page, url, javaScriptEnabled ? "hydrated" : "load");
        const section = inSection(page, daySectionId);
        const themed = section.getByRole("button", { name: dayNames.themed });
        const own = section.getByRole("button", { name: dayNames.own });

        expect(await themed.getAttribute("data-size")).toBe(dayTheme.size);
        expect((await themed.getAttribute("class"))?.split(" ")).toContain(dayTheme.rootClass);
        expect(await own.getAttribute("data-size")).toBe("sm");
      } finally {
        await context.close();
      }
    });
  });
});
