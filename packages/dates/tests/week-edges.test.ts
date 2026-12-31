import { expect, test } from "vite-plus/test";
import { getEndOfWeek } from "#/src/get-end-of-week.ts";
import { getStartOfWeek } from "#/src/get-start-of-week.ts";

test("a week runs from Monday to Sunday, or from the day that is given", () => {
  const edges = (firstDayOfWeek?: 0 | 6) => [
    getStartOfWeek("2022-05-19", firstDayOfWeek),
    getEndOfWeek("2022-05-19", firstDayOfWeek),
  ];
  expect(edges()).toEqual(["2022-05-16", "2022-05-22"]);
  expect(edges(0)).toEqual(["2022-05-15", "2022-05-21"]);
  expect(edges(6)).toEqual(["2022-05-14", "2022-05-20"]);
});

test("a text that is no date gives no week", () => {
  expect([getStartOfWeek("no date"), getEndOfWeek("no date")]).toEqual([
    "Invalid Date",
    "Invalid Date",
  ]);
});
