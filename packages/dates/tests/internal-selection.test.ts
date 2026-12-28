import { describe, expect, test } from "vite-plus/test";
import { type Period } from "#/src/internal-periods.ts";
import { type SelectedDates } from "#/src/internal-selected-dates.ts";
import { type Selection, selectionAfter, type SelectionRules } from "#/src/internal-selection.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

const days: SelectionRules = { period: "day" };

function selecting(selected: SelectedDates, hovered: string | null = null): Selection {
  return { selected, hovered };
}

function requestedBy(selected: SelectedDates, date: string, rules: SelectionRules) {
  return selectionAfter(selecting(selected), { kind: "pick", date }, rules).requested?.value;
}

onEveryTemporal(() => {
  test("a pick of one date asks for it, and asks for it again when it is selected", () => {
    expect(requestedBy({ type: "default", value: null }, "2026-05-15", days)).toBe("2026-05-15");
    expect(requestedBy({ type: "default", value: "2026-05-15" }, "2026-05-15", days)).toBe(
      "2026-05-15",
    );
  });

  test("a pick of one of several dates adds it at the end, or takes it out", () => {
    const selected: SelectedDates = { type: "multiple", value: ["2026-05-15", "2026-05-01"] };

    expect(requestedBy(selected, "2026-05-10", days)).toEqual([
      "2026-05-15",
      "2026-05-01",
      "2026-05-10",
    ]);
    expect(requestedBy(selected, "2026-05-15", days)).toEqual(["2026-05-01"]);
  });

  test("the first pick of a range is its start, the second its other end in date order, and the third a new start", () => {
    const started: SelectedDates = { type: "range", value: ["2026-05-15", null] };

    expect(requestedBy({ type: "range", value: [null, null] }, "2026-05-15", days)).toEqual([
      "2026-05-15",
      null,
    ]);
    expect(requestedBy(started, "2026-05-20", days)).toEqual(["2026-05-15", "2026-05-20"]);
    expect(requestedBy(started, "2026-05-10", days)).toEqual(["2026-05-10", "2026-05-15"]);
    expect(
      requestedBy({ type: "range", value: ["2026-05-10", "2026-05-15"] }, "2026-05-12", days),
    ).toEqual(["2026-05-12", null]);
  });

  test("a range that has an end and no start gets a new start", () => {
    expect(requestedBy({ type: "range", value: [null, "2026-05-15"] }, "2026-05-20", days)).toEqual(
      ["2026-05-20", null],
    );
  });

  describe.each([
    ["day", "2026-05-15", "2026-05-15"],
    ["month", "2026-05-15", "2026-05-01"],
    ["quarter", "2026-05-15", "2026-04-01"],
    ["year", "2026-05-15", "2026-01-01"],
  ] as [Period, string, string][])("in a picker of a %s", (period, picked, control) => {
    test("a second pick of the start empties the range, or makes a range of one date when that is allowed", () => {
      const started: SelectedDates = { type: "range", value: [picked, null] };

      expect(requestedBy(started, control, { period })).toEqual([null, null]);
      expect(requestedBy(started, control, { period, allowSingleDateInRange: true })).toEqual([
        control,
        picked,
      ]);
    });

    test("a pick of the selected date empties the value only when it may be deselected", () => {
      const selected: SelectedDates = { type: "default", value: picked };

      expect(requestedBy(selected, control, { period, allowDeselect: true })).toBeNull();
      expect(requestedBy(selected, control, { period })).toBe(control);
    });

    test("a pick takes out every one of several dates that is in it", () => {
      expect(
        requestedBy({ type: "multiple", value: [picked, "2020-02-02", control] }, control, {
          period,
        }),
      ).toEqual(["2020-02-02"]);
    });
  });

  test("a date is hovered only while a range has a start and no end, and until the pointer leaves", () => {
    const started = selecting({ type: "range", value: ["2026-05-15", null] });
    const empty = selecting({ type: "range", value: [null, null] });
    const hover = { kind: "hover", date: "2026-05-20" } as const;
    const { selection } = selectionAfter(started, hover, days);

    expect(selection.hovered).toBe("2026-05-20");
    expect(selectionAfter(empty, hover, days).selection.hovered).toBeNull();
    expect(selectionAfter(selection, { kind: "leave" }, days).selection.hovered).toBeNull();
  });

  test("a value from outside keeps the hover only when it is a range with a start and no end", () => {
    const hovering = selecting({ type: "range", value: ["2026-05-15", null] }, "2026-05-20");
    const hoveredAfter = (selected: SelectedDates) =>
      selectionAfter(hovering, { kind: "receive", selected }, days).selection.hovered;

    expect(hoveredAfter({ type: "range", value: ["2026-05-01", null] })).toBe("2026-05-20");
    expect(hoveredAfter({ type: "range", value: ["2026-05-15", "2026-05-20"] })).toBeNull();
    expect(hoveredAfter({ type: "range", value: [null, null] })).toBeNull();
    expect(hoveredAfter({ type: "range", value: [null, "2026-05-20"] })).toBeNull();
    expect(hoveredAfter({ type: "default", value: "2026-05-15" })).toBeNull();
    expect(hoveredAfter({ type: "multiple", value: ["2026-05-15"] })).toBeNull();
  });

  test("a preset is asked for as it is, but a preset of no dates of several asks for nothing", () => {
    const picked = selecting({ type: "multiple", value: ["2026-05-15"] });
    const requestedByPreset = (selected: SelectedDates) =>
      selectionAfter(picked, { kind: "preset", selected }, days).requested;

    expect(requestedByPreset({ type: "multiple", value: ["2026-05-02", "2026-05-01"] })).toEqual({
      type: "multiple",
      value: ["2026-05-02", "2026-05-01"],
    });
    expect(requestedByPreset({ type: "multiple", value: [] })).toBeUndefined();
    expect(requestedByPreset({ type: "default", value: null })).toEqual({
      type: "default",
      value: null,
    });
  });
});
