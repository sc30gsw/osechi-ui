import { expect, test } from "vite-plus/test";
import { getQuarterStart } from "#/src/get-quarter-start.ts";

test("a date gives the first day of its quarter", () => {
  expect(getQuarterStart("2022-03-31")).toBe("2022-01-01");
  expect(getQuarterStart("2022-04-01")).toBe("2022-04-01");
  expect(getQuarterStart(new Date(2022, 11, 31, 23, 59))).toBe("2022-10-01");
  expect(getQuarterStart("no date")).toBe("Invalid Date");
});
