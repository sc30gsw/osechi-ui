import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { getDefaultClampedDate } from "#/src/get-default-clamped-date.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2022, 4, 17, 15, 30) });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

onEveryTemporal(() => {
  test.each([
    [undefined, undefined, "2022-05-17"],
    ["2024-01-01", undefined, "2024-01-01"],
    [undefined, "2020-01-01", "2020-01-01"],
    ["2022-05-17 18:00:00", undefined, "2022-05-17"],
    [undefined, "2022-05-17", "2022-05-17"],
    [new Date(2023, 0, 5), new Date(2024, 0, 5), "2023-01-05"],
  ])("from %s to %s, today gives %s", (minDate, maxDate, given) => {
    expect(getDefaultClampedDate({ minDate, maxDate })).toBe(given);
  });

  test("reads today in UTC where the machine names no time zone", () => {
    vi.stubEnv("TZ", "");
    vi.setSystemTime(Date.UTC(2022, 4, 17, 23, 30));

    expect(getDefaultClampedDate({ minDate: undefined, maxDate: undefined })).toBe("2022-05-17");
  });
});
