import * as fc from "fast-check";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import { assignTime } from "#/src/functions.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";
import { wholeTimes } from "#/tests/support/times.ts";

onEveryTemporal(() => {
  test.each([
    ["2021-01-01", "12:34:56", "2021-01-01 12:34:56"],
    ["2021-01-01 12:34:56", "01:02:03", "2021-01-01 01:02:03"],
    ["2021-01-01 12:34:56", "01:02", "2021-01-01 01:02:00"],
    ["2021-01-01 12:34:56", "", "2021-01-01 12:34:56"],
    ["2021-12-31", "24:00", "2022-01-01 00:00:00"],
    ["2021-01-01", "10:60:60", "2021-01-01 11:01:00"],
    ["2021-01-01", "1.5:00", "2021-01-01 01:00:00"],
    ["2021-01-01", "-1:00", "2020-12-31 23:00:00"],
    ["2021-01-01", "12", "Invalid Date"],
    ["2021-01-01", "noon", "Invalid Date"],
    ["2021-01-01", "9:30 AM", "Invalid Date"],
    ["2021-01-01", "Infinity:00", "Invalid Date"],
    ["2021-01-01", "9999999999:00", "Invalid Date"],
    ["not a date", "12:34:56", "Invalid Date"],
    ["not a date", "", "Invalid Date"],
  ])("puts on %s the time %o as %s", (date, time, written) => {
    expect(assignTime(date, time)).toBe(written);
  });

  test("puts the time on today when there is no date, and writes now when there is no time", () => {
    vi.stubEnv("TZ", "Asia/Tokyo");
    onTestFinished(() => {
      vi.unstubAllEnvs();
    });
    const now = () =>
      Temporal.Now.plainDateTimeISO()
        .toString({ smallestUnit: "second", roundingMode: "trunc" })
        .replace("T", " ");
    const before = now();
    const noon = assignTime(null, "12:34:56");
    const written = assignTime(null, "");
    const after = now();

    expect([before, after].map((each) => `${each.slice(0, 10)} 12:34:56`)).toContain(noon);
    expect([before, written, after].toSorted()).toEqual([before, written, after]);
  });

  test("reads now in UTC where the machine names no time zone", () => {
    vi.stubEnv("TZ", "");
    onTestFinished(() => {
      vi.unstubAllEnvs();
    });
    const now = () => new Date().toISOString().slice(0, 19).replace("T", " ");
    const before = now();
    const written = assignTime(null, "");
    const after = now();

    expect(Temporal.Now.timeZoneId()).toBe("Etc/Unknown");
    expect([before, written, after].toSorted()).toEqual([before, written, after]);
  });

  test.each([
    ["America/New_York", "skips", 3],
    ["Asia/Tokyo", "has", 2],
  ])("keeps the day and the time given in %s, which %s that time", (zone, _, hourOfADate) => {
    vi.stubEnv("TZ", zone);
    onTestFinished(() => {
      vi.unstubAllEnvs();
    });

    expect(new Date(2026, 2, 8, 2, 30).getHours()).toBe(hourOfADate);
    expect(assignTime("2026-03-08", "02:30")).toBe("2026-03-08 02:30:00");
  });

  test("a time of the day replaces the time and keeps the day", async (context) => {
    const days = fc.date({
      min: new Date(Date.UTC(0, 0, 1)),
      max: new Date(Date.UTC(9999, 11, 31)),
      noInvalidDate: true,
    });
    await assertProperty(
      context,
      fc.property(days, wholeTimes(), (day, { text }) => {
        const value = day.toISOString().slice(0, 19).replace("T", " ");

        expect(assignTime(value, text)).toBe(`${value.slice(0, 10)} ${text}`);
      }),
    );
  });
});
