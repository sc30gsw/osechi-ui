import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { decadeRange, listRows } from "#/src/internal-lists.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { dates } from "#/tests/support/dates.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

onEveryTemporal(() => {
  test("a year lists its months in four rows of three", () => {
    expect(listRows("2022-05-17", "month")).toEqual([
      ["2022-01-01", "2022-02-01", "2022-03-01"],
      ["2022-04-01", "2022-05-01", "2022-06-01"],
      ["2022-07-01", "2022-08-01", "2022-09-01"],
      ["2022-10-01", "2022-11-01", "2022-12-01"],
    ]);
  });

  test("a year lists its quarters in one row", () => {
    expect(listRows("2022-05-17", "quarter")).toEqual([
      ["2022-01-01", "2022-04-01", "2022-07-01", "2022-10-01"],
    ]);
  });

  test("a decade lists its years in rows of three with the last year alone", () => {
    expect(listRows("2022-05-17", "year")).toEqual([
      ["2020-01-01", "2021-01-01", "2022-01-01"],
      ["2023-01-01", "2024-01-01", "2025-01-01"],
      ["2026-01-01", "2027-01-01", "2028-01-01"],
      ["2029-01-01"],
    ]);
  });

  test("a decade runs from the year that ends in 0 to the one that ends in 9", () => {
    expect(decadeRange("2022-01-01")).toEqual(["2020-01-01", "2029-01-01"]);
    expect(decadeRange("2011-01-01")).toEqual(["2010-01-01", "2019-01-01"]);
  });

  test("any date is in one control of each of its lists", async (context) => {
    await assertProperty(
      context,
      fc.property(dates, (date) => {
        const year = date.slice(0, 4);
        const firstMonthOfTheQuarter = Math.floor((Number(date.slice(5, 7)) - 1) / 3) * 3 + 1;
        const quarter = String(firstMonthOfTheQuarter).padStart(2, "0");
        expect(listRows(date, "month").flat()).toContain(`${date.slice(0, 7)}-01`);
        expect(listRows(date, "quarter").flat()).toContain(`${year}-${quarter}-01`);
        expect(listRows(date, "year").flat()).toContain(`${year}-01-01`);
      }),
    );
  });
});
