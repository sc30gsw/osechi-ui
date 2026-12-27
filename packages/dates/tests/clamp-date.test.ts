import { expect, test, vi } from "vite-plus/test";
import { clampDate } from "#/src/clamp-date.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

onEveryTemporal(() => {
  test("clamping keeps a moment inside the bounds and gives the bound it passes", () => {
    const bounds = { minDate: "2022-04-11 10:00:00", maxDate: "2022-04-20" };
    expect(clampDate(undefined, undefined, "2022-04-15 12:00:00")).toBe("2022-04-15 12:00:00");
    expect(clampDate(bounds.minDate, bounds.maxDate, "2022-04-15")).toBe("2022-04-15 00:00:00");
    expect(clampDate(bounds.minDate, bounds.maxDate, "2022-04-11 09:59:59")).toBe(
      "2022-04-11 10:00:00",
    );
    expect(clampDate(bounds.minDate, bounds.maxDate, "2022-04-20 00:00:01")).toBe(
      "2022-04-20 00:00:00",
    );
    expect(clampDate(bounds.minDate, bounds.maxDate, "not a date")).toBe("Invalid Date");
    expect(clampDate("2023-01-01", undefined, "2022-04-15")).toBe("2023-01-01 00:00:00");
  });

  test("a midnight that a change of the clocks skips is kept", () => {
    vi.stubEnv("TZ", "Asia/Tokyo");
    try {
      expect(new Date(1948, 4, 2).getHours()).toBe(1);
      expect(clampDate(undefined, undefined, "1948-05-02")).toBe("1948-05-02 00:00:00");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  test("a Date and an empty bound are read as the other date functions read them", () => {
    expect(clampDate(null, "", new Date(2022, 3, 15, 9))).toBe("2022-04-15 09:00:00");
    expect(clampDate(new Date(2022, 3, 20), null, "2022-04-15")).toBe("2022-04-20 00:00:00");
  });
});
