import { expect, onTestFinished, test, vi } from "vite-plus/test";
import { getDefaultClampedDate } from "#/src/get-default-clamped-date.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

test.each([
  [undefined, undefined, "2022-05-17"],
  ["2024-01-01", undefined, "2024-01-01"],
  [undefined, "2020-01-01", "2020-01-01"],
  ["2022-05-17 18:00:00", undefined, "2022-05-17"],
  [undefined, "2022-05-17", "2022-05-17"],
  [new Date(2023, 0, 5), new Date(2024, 0, 5), "2023-01-05"],
])("from %s to %s, today gives %s", (minDate, maxDate, given) => {
  vi.useFakeTimers({ now: new Date(2022, 4, 17, 15, 30) });
  onTestFinished(() => {
    vi.useRealTimers();
  });

  expect(getDefaultClampedDate({ minDate, maxDate })).toBe(given);
});

onEveryTemporal(() => {
  test("reads today in UTC where the machine names no time zone", () => {
    vi.stubEnv("TZ", "");
    onTestFinished(() => {
      vi.unstubAllEnvs();
    });
    const now = () => new Date().toISOString().slice(0, 10);
    const before = now();
    const today = getDefaultClampedDate({ minDate: undefined, maxDate: undefined });

    expect(Temporal.Now.timeZoneId()).toBe("Etc/Unknown");
    expect([before, now()]).toContain(today);
  });
});
