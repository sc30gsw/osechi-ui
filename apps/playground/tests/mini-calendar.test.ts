import { expect, inject, test } from "vite-plus/test";
import { miniCalendarNames, miniCalendarSectionId } from "#/src/sections/mini-calendar-setups.ts";
import { opened } from "#/tests/support/opening.ts";
import { inEveryEngine } from "#/tests/support/playground.ts";
import { inSection } from "#/tests/support/in-section.ts";

const url = inject("playgroundUrl");

inEveryEngine((browser) => {
  test("the server renders its own today as the first day, and after hydration the reader's today takes its place and turns", async () => {
    const context = await browser().newContext({ timezoneId: "Asia/Tokyo" });
    try {
      const page = await context.newPage();
      const problems: string[] = [];
      page.on("pageerror", (error) => problems.push(String(error)));
      page.on("console", (message) => {
        if (["error", "warning"].includes(message.type())) problems.push(message.text());
      });
      await page.clock.setFixedTime("2031-07-30T16:00:00Z");
      const html = await (await fetch(url)).text();
      await opened(page, url, "hydrated");
      const calendar = inSection(page, miniCalendarSectionId).getByRole("group", {
        name: miniCalendarNames.today,
      });
      const first = () => calendar.locator("[aria-pressed]").first().getAttribute("aria-label");

      expect(html, "the server's markup").not.toContain("2031-07-31");
      await expect.poll(first).toBe("Jul 31, 2031-07-31");
      await calendar.getByRole("button", { name: "Next" }).click();
      await expect.poll(first).toBe("Aug 7, 2031-08-07");
      expect(problems, "errors and warnings of the page").toEqual([]);
    } finally {
      await context.close();
    }
  });
});
