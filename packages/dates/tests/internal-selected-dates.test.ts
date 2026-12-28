import { expect, test } from "vite-plus/test";
import { periodStart } from "#/src/internal-periods.ts";
import {
  inDateOrder,
  pickedStart,
  selectedDates,
  writeStart,
} from "#/src/internal-selected-dates.ts";
import { startOfWeek } from "#/src/internal-weeks.ts";
import { toDateTimeString } from "#/src/to-date-time-string.ts";
import { type DatePickerType, type DayOfWeek } from "#/src/types.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

const quarterStart = writeStart((date) => periodStart(date, "quarter"));

onEveryTemporal(() => {
  test.each([
    ["default", null],
    ["multiple", []],
    ["range", [null, null]],
  ] as [DatePickerType, unknown][])("with no value given, type %s selects %j", (type, value) => {
    expect(selectedDates({ type, value: undefined })).toEqual({ type, value });
  });

  test("a value is written as days, whatever form each date has", () => {
    expect(selectedDates({ type: "default", value: new Date(2026, 4, 15, 13) }).value).toBe(
      "2026-05-15",
    );
    expect(
      selectedDates({ type: "multiple", value: ["2026-05-15 10:00:00", "2026-05-01"] }).value,
    ).toEqual(["2026-05-15", "2026-05-01"]);
    expect(
      selectedDates({ type: "range", value: [new Temporal.PlainDate(2026, 5, 1), null] }).value,
    ).toEqual(["2026-05-01", null]);
  });

  test("a value keeps its times when it is written with them", () => {
    expect(
      selectedDates({ type: "range", value: ["2026-05-15T10:30", null] }, toDateTimeString).value,
    ).toEqual(["2026-05-15 10:30:00", null]);
  });

  test.each(["", "not a date", new Date(Number.NaN)])(
    "%j is no date, so nothing is selected in its place",
    (date) => {
      expect(selectedDates({ type: "default", value: date }).value).toBeNull();
      expect(selectedDates({ type: "multiple", value: [date, "2026-05-01"] }).value).toEqual([
        "2026-05-01",
      ]);
      expect(selectedDates({ type: "range", value: [date, "2026-05-01"] }).value).toEqual([
        null,
        "2026-05-01",
      ]);
      expect(selectedDates({ type: "default", value: date }, quarterStart).value).toBeNull();
    },
  );

  test("a value is written as the start of the quarter each date is in", () => {
    expect(selectedDates({ type: "default", value: "2026-05-15" }, quarterStart).value).toBe(
      "2026-04-01",
    );
    expect(
      selectedDates({ type: "range", value: [null, new Date(2026, 7, 20)] }, quarterStart).value,
    ).toEqual([null, "2026-07-01"]);
  });

  test.each([
    [0, "2026-03-01", "2026-03-15"],
    [1, "2026-03-02", "2026-03-16"],
    [6, "2026-02-28", "2026-03-14"],
  ] as [DayOfWeek, string, string][])(
    "with weeks that start on day %i, a value is written as the start of the week each date is in",
    (firstDayOfWeek, first, second) => {
      const weekStart = writeStart((date) => startOfWeek(date, firstDayOfWeek));

      expect(
        selectedDates({ type: "multiple", value: ["2026-03-04 09:00", "2026-03-20"] }, weekStart)
          .value,
      ).toEqual([first, second]);
    },
  );

  test("several dates are put in order, and a range or one date is left as it is", () => {
    expect(
      inDateOrder({ type: "multiple", value: ["2026-05-02", "2025-12-31", "2026-05-01"] }).value,
    ).toEqual(["2025-12-31", "2026-05-01", "2026-05-02"]);
    expect(inDateOrder({ type: "range", value: ["2026-05-02", "2026-05-01"] }).value).toEqual([
      "2026-05-02",
      "2026-05-01",
    ]);
  });

  test("only a range with a start and no end has a picked start", () => {
    expect(pickedStart({ type: "range", value: ["2026-05-02", null] })).toBe("2026-05-02");
    expect(pickedStart({ type: "range", value: [null, "2026-05-02"] })).toBeNull();
    expect(pickedStart({ type: "range", value: ["2026-05-01", "2026-05-02"] })).toBeNull();
    expect(pickedStart({ type: "default", value: "2026-05-02" })).toBeNull();
  });
});
