import { expect, inject, test } from "vite-plus/test";
import { calendarNames, calendarSectionId } from "#/src/sections/calendar-setups.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { opened } from "#/tests/support/opening.ts";
import { inEveryEngine } from "#/tests/support/playground.ts";

const url = inject("playgroundUrl");

inEveryEngine((browser) => {
  test("a calendar without a date shows the reader's month once hydrated, whatever month the server rendered", async () => {
    const context = await browser().newContext({ timezoneId: "Asia/Tokyo" });
    try {
      const page = await context.newPage();
      const problems: string[] = [];
      page.on("pageerror", (error) => problems.push(String(error)));
      page.on("console", (message) => {
        if (["error", "warning"].includes(message.type())) problems.push(message.text());
      });
      await page.clock.setFixedTime("2031-05-31T16:00:00Z");
      const html = await (await fetch(url)).text();
      await opened(page, url, "hydrated");
      const calendar = inSection(page, calendarSectionId).getByRole("group", {
        name: calendarNames.today,
      });
      const month = calendar.getByRole("combobox", { name: "Month" });
      const year = calendar.getByRole("combobox", { name: "Year" });
      const shown = async () => ({
        month: await month.inputValue(),
        year: await year.inputValue(),
        lastYear: await year.locator("option").last().textContent(),
        firstDay: await calendar.locator("tbody button").first().getAttribute("aria-label"),
        weeks: await calendar.locator("tbody tr").count(),
      });

      expect(html, "the server's markup").not.toContain("June 2031");
      await expect.poll(shown).toEqual({
        month: "5",
        year: "2031",
        lastYear: "2081",
        firstDay: "26 May 2031",
        weeks: 6,
      });
      await calendar.locator('button[data-direction="next"]').click();
      await expect
        .poll(shown)
        .toMatchObject({ month: "6", year: "2031", firstDay: "30 June 2031" });
      expect(problems, "errors and warnings of the page").toEqual([]);
    } finally {
      await context.close();
    }
  });
});
