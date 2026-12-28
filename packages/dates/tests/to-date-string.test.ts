import * as fc from "fast-check";
import { afterEach, expect, expectTypeOf, test, vi } from "vite-plus/test";
import { toDateString } from "#/src/to-date-string.ts";
import { toDateTimeString } from "#/src/to-date-time-string.ts";
import { type DateValue } from "#/src/types.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { onEveryTemporal, temporals } from "#/tests/support/temporals.ts";

afterEach(() => {
  vi.unstubAllEnvs();
});

onEveryTemporal(() => {
  test.each([
    ["2021-09-13", "2021-09-13"],
    ["2021-09-13T00:00:00.000", "2021-09-13"],
    ["2021-09-13 12:30:55", "2021-09-13"],
    ["Mon Sep 13 2021", "2021-09-13"],
    ["09/13/2021", "2021-09-13"],
    ["2021/9/3", "2021-09-03"],
    ["2021-09", "2021-09-01"],
    ["2021", "2021-01-01"],
    ["0050-02-03", "0050-02-03"],
    ["+012021-09-13", "+012021-09-13"],
  ])("writes the string %s as %s", (value, written) => {
    expect(toDateString(value)).toBe(written);
  });

  test("moves a day the month does not have into the next month, as Date does", () => {
    expect(toDateString("2021-02-31")).toBe("2021-03-03");
  });

  test("writes a day that the local calendar skips as it was given", () => {
    vi.stubEnv("TZ", "Pacific/Apia");

    expect(new Date(2011, 11, 30).getDate()).toBe(31);
    expect(toDateString("2011-12-30")).toBe("2011-12-30");
  });

  test("reads a Date and a number of milliseconds by their local fields", () => {
    const lateOnTheThirteenth = new Date(2021, 8, 13, 23, 59);

    expect(toDateString(lateOnTheThirteenth)).toBe("2021-09-13");
    expect(toDateString(lateOnTheThirteenth.getTime())).toBe("2021-09-13");
  });

  test("reads a string with an offset as the local day of that moment, as a Date is", () => {
    const earlyOnTheThirteenth = new Date(2021, 8, 13, 0, 1);

    expect(toDateString(earlyOnTheThirteenth.toISOString())).toBe("2021-09-13");
    vi.stubEnv("TZ", "Asia/Tokyo");
    expect(toDateString("2021-09-13T20:00:00Z")).toBe("2021-09-14");
  });

  test("reads a year alone as its first day, also west of Greenwich", () => {
    vi.stubEnv("TZ", "America/New_York");

    expect(toDateString("2021")).toBe("2021-01-01");
  });

  test("gives an empty value back as it is", () => {
    expect(toDateString(null)).toBeNull();
    expect(toDateString(undefined)).toBeUndefined();
    expect(toDateString("")).toBe("");
  });

  test("says so when the value is no date", () => {
    expect(toDateString("tomorrow")).toBe("Invalid Date");
    expect(toDateString(new Date(Number.NaN))).toBe("Invalid Date");
  });

  test("reads a string up to the first and the last day a Date can hold, and calls one past them no date", () => {
    expect(toDateString("-271821-04-20")).toBe("-271821-04-20");
    expect(toDateString("+275760-09-13")).toBe("+275760-09-13");

    for (const outside of ["-271821-04-19", "+275760-09-14", "-999999-01-01", "+999999-01-01"]) {
      expect(toDateString(outside)).toBe("Invalid Date");
      expect(toDateTimeString(outside)).toBe("Invalid Date");
    }
  });

  test("agrees with Date for every day and time of 400 years", async (context) => {
    await assertProperty(
      context,
      fc.property(
        fc.date({ min: new Date(1800, 0, 1), max: new Date(2200, 0, 1), noInvalidDate: true }),
        (date) => {
          const asUtc = new Date(
            Date.UTC(
              date.getFullYear(),
              date.getMonth(),
              date.getDate(),
              date.getHours(),
              date.getMinutes(),
              date.getSeconds(),
            ),
          ).toISOString();

          expect(toDateString(date)).toBe(asUtc.slice(0, 10));
          expect(toDateTimeString(date)).toBe(asUtc.slice(0, 19).replace("T", " "));
          expect(toDateTimeString(asUtc.slice(0, 19))).toBe(asUtc.slice(0, 19).replace("T", " "));
        },
      ),
    );
  });
});

test.each(temporals)("reads the values of %s, also in another calendar", (_, implementation) => {
  const date = new implementation.PlainDate(2021, 9, 13);
  const dateTime = new implementation.PlainDateTime(2021, 9, 13, 12, 30);

  expect(toDateString(date)).toBe("2021-09-13");
  expect(toDateString(date.withCalendar("gregory"))).toBe("2021-09-13");
  expect(toDateString(dateTime)).toBe("2021-09-13");
  expect(toDateTimeString(date)).toBe("2021-09-13 00:00:00");
  expect(toDateTimeString(dateTime)).toBe("2021-09-13 12:30:00");
});

test("a plain date is a date value and an empty value keeps its type", () => {
  expectTypeOf(toDateString("2021-09-13")).toEqualTypeOf<string>();
  expectTypeOf(toDateString(null)).toEqualTypeOf<null>();
  expectTypeOf(toDateString(new Date() as Date | null)).toEqualTypeOf<string | null>();
  expectTypeOf<Temporal.PlainDate>().toExtend<DateValue>();
  expectTypeOf<Temporal.PlainDateTime>().toExtend<DateValue>();
  expectTypeOf<Temporal.ZonedDateTime>().not.toExtend<DateValue>();
  expectTypeOf<Temporal.PlainTime>().not.toExtend<DateValue>();
});
