import { expect, test } from "vite-plus/test";
import { createCalendar } from "#/src/create-calendar.ts";

test("each step works on the server, where no user has pressed anything", () => {
  const calendar = createCalendar({ defaultDate: "2025-01-01" });
  expect(() => {
    calendar.setDate("2026-01-01");
    calendar.next();
    calendar.setLevel("year");
  }).not.toThrow();
});
