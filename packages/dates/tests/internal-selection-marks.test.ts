import { expect, test } from "vite-plus/test";
import { type SelectedDates } from "#/src/internal-selected-dates.ts";
import { dateMarks, weekDayMarks } from "#/src/internal-selection-marks.ts";
import { type Selection } from "#/src/internal-selection.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

const week = Array.from({ length: 7 }, (_, index) => `2026-05-1${index}`);

function drawn(value: [string | null, string | null], hovered: string | null = null): string {
  return week
    .map((date) => {
      const marks = dateMarks({ selected: { type: "range", value }, hovered }, date, "day");
      if (marks.firstInRange && marks.lastInRange) return "|";
      if (marks.firstInRange) return "[";
      if (marks.lastInRange) return "]";
      return marks.inRange ? "-" : ".";
    })
    .join("");
}

onEveryTemporal(() => {
  test("a range marks its ends and every day from one to the other, whichever way round it is given", () => {
    expect(drawn(["2026-05-11", "2026-05-14"])).toBe(".[--]..");
    expect(drawn(["2026-05-14", "2026-05-11"])).toBe(".]--[..");
    expect(drawn(["2026-05-13", "2026-05-13"])).toBe("...|...");
    expect(drawn(["2026-04-30", "2026-05-12"])).toBe("--]....");
    for (const value of [
      ["2026-05-11", "2026-05-14"],
      ["2026-05-14", "2026-05-11"],
      ["2026-05-11 10:30:00", "2026-05-14 09:00:00"],
    ] as const) {
      const selection: Selection = {
        selected: { type: "range", value: [...value] },
        hovered: null,
      };
      expect(dateMarks(selection, "2026-05-11", "day")).toMatchObject({ inRange: true });
      expect(dateMarks(selection, "2026-05-14", "day")).toMatchObject({ inRange: true });
    }
  });

  test("a hovered date previews the range from the picked start to it, and turns the start into the end when it is before", () => {
    expect(drawn(["2026-05-13", null])).toBe("...[...");
    expect(drawn(["2026-05-13", null], "2026-05-15")).toBe("...[--.");
    expect(drawn(["2026-05-13", null], "2026-05-11")).toBe(".--]...");
    expect(drawn(["2026-05-13 10:30:00", null], "2026-05-13")).toBe("...[...");
  });

  test("a range with only an end marks the end and previews nothing", () => {
    expect(drawn([null, "2026-05-13"], "2026-05-11")).toBe("...]...");
  });

  test.each([
    ["month", "2026-05-01", "2026-06-01"],
    ["quarter", "2026-04-01", "2026-07-01"],
    ["year", "2026-01-01", "2025-01-01"],
  ] as const)(
    "a date inside a %s selects its control, for each type",
    (period, control, otherControl) => {
      const selections: SelectedDates[] = [
        { type: "default", value: "2026-05-15" },
        { type: "multiple", value: ["2026-05-15"] },
        { type: "range", value: ["2026-05-15", null] },
      ];
      for (const selected of selections) {
        const selection = { selected, hovered: null };
        expect(dateMarks(selection, control, period)).toMatchObject({
          selected: true,
          autofocus: true,
        });
        expect(dateMarks(selection, otherControl, period)).toMatchObject({
          selected: false,
          autofocus: false,
        });
      }
    },
  );

  test("each of several dates is selected and in no range, and the first one is the one to focus", () => {
    const selection: Selection = {
      selected: { type: "multiple", value: ["2026-05-14", "2026-05-11"] },
      hovered: null,
    };
    const marked = week.map((date) => dateMarks(selection, date, "day"));

    expect(week.filter((_, index) => marked[index].selected)).toEqual(["2026-05-11", "2026-05-14"]);
    expect(week.filter((_, index) => marked[index].autofocus)).toEqual(["2026-05-14"]);
    expect(
      marked.filter(
        ({ inRange, firstInRange, lastInRange }) => inRange || firstInRange || lastInRange,
      ),
    ).toEqual([]);
  });

  test("a day of a week has the marks of the week and is never the one to focus", () => {
    const selection: Selection = {
      selected: { type: "range", value: ["2026-05-11", "2026-05-25"] },
      hovered: null,
    };
    const plain = { selected: false, inRange: false, firstInRange: false, lastInRange: false };

    expect(weekDayMarks(selection, "2026-05-11", "2026-05-11")).toEqual({
      ...plain,
      selected: true,
      inRange: true,
      firstInRange: true,
      weekHovered: true,
    });
    expect(weekDayMarks(selection, "2026-05-18", "2026-05-11")).toEqual({
      ...plain,
      inRange: true,
      weekHovered: false,
    });
    expect(weekDayMarks(selection, "2026-06-01", null)).toEqual({ ...plain, weekHovered: false });
  });
});
