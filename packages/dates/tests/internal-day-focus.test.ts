import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import {
  type DayCommand,
  dayCommandOf,
  type DayView,
  moveFromDay,
  weekCommandOf,
} from "#/src/internal-day-focus.ts";
import { addPeriods, isSamePeriod } from "#/src/internal-periods.ts";
import { monthWeeks, startOfWeek } from "#/src/internal-weeks.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { dates, dayNumber, daysOfWeek, writtenDay } from "#/tests/support/dates.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

function viewOf(view: Partial<DayView>): DayView {
  return {
    date: "2022-04-11",
    controls: "days",
    isDisabled: () => false,
    canTurn: () => true,
    ...view,
  };
}

function press(date: string, key: string, view: Partial<DayView> = {}, isShift = false) {
  const command = dayCommandOf({ key, isShift, isRtl: false });
  return command && moveFromDay({ date, column: 0 }, command, viewOf(view));
}

const nextMonth = { to: "next", showing: "2022-05-11" };
const previousMonth = { to: "previous", showing: "2022-03-11" };
const nothingHere = (from: string, to: string) => (date: string) => date >= from && date <= to;

onEveryTemporal(() => {
  test("the arrows step by a day or a week, mirrored in a page that reads right to left", () => {
    const daysOf = (isRtl: boolean) =>
      ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].map((key) =>
        dayCommandOf({ key, isShift: false, isRtl }),
      );
    const steps = (days: number[]) => days.map((count) => ({ kind: "step", days: count }));
    expect(daysOf(false)).toEqual(steps([-7, 7, -1, 1]));
    expect(daysOf(true)).toEqual(steps([-7, 7, 1, -1]));
    expect(dayCommandOf({ key: "a", isShift: false, isRtl: false })).toBeUndefined();
  });

  test("a week control answers to up and down only", () => {
    expect(weekCommandOf("ArrowUp")).toEqual({ kind: "step", days: -7 });
    expect(weekCommandOf("ArrowDown")).toEqual({ kind: "step", days: 7 });
    expect(["ArrowLeft", "ArrowRight", "Home", "PageUp"].map(weekCommandOf)).toEqual(
      Array.from({ length: 4 }),
    );
  });

  test("a jump goes to the same day a year or ten years away, or to the nearest enabled day of that month", () => {
    const jump = (date: string, period: "year" | "decade", view: Partial<DayView> = {}) =>
      moveFromDay({ date, column: 0 }, { kind: "jump", to: "next", period }, viewOf(view));
    const onward = (showing: string) => ({ to: "next", showing });
    expect(jump("2022-04-15", "year")).toEqual({
      date: "2023-04-15",
      column: 0,
      turn: onward("2023-04-11"),
    });
    expect(jump("2022-04-15", "decade")?.date).toBe("2032-04-15");
    expect(jump("2022-03-31", "year")?.date, "a day of the month before").toBe("2023-03-31");
    expect(jump("2022-04-15", "year", { columnsToScroll: 2 })).toEqual({
      date: "2024-04-15",
      column: 0,
      turn: onward("2024-04-11"),
    });
    const from = (first: string) => ({ isDisabled: (date: string) => date >= first });
    expect(jump("2022-04-15", "year", from("2023-04-10"))?.date).toBe("2023-04-09");
    expect(jump("2022-04-15", "year", { isDisabled: () => true })?.date).toBe("2023-04-15");
    expect(jump("2022-04-15", "year", { maxDate: "2022-12-24" })).toEqual({
      date: "2022-12-15",
      column: 0,
      turn: onward("2022-12-24"),
    });
    expect(jump("2022-04-15", "year", { maxDate: "2022-04-30" })).toBeUndefined();
  });

  test("an arrow goes to a day of another month that the grid shows, and turns the page beyond it", () => {
    expect(press("2022-04-01", "ArrowLeft")).toEqual({ date: "2022-03-31", column: 0 });
    expect(press("2022-03-31", "ArrowUp")).toEqual({
      date: "2022-03-24",
      column: 0,
      turn: previousMonth,
    });
  });

  test("a hidden day of another month is reached on its own page", () => {
    expect(press("2022-04-01", "ArrowLeft", { hideOutsideDates: true })).toEqual({
      date: "2022-03-31",
      column: 0,
      turn: previousMonth,
    });
  });

  test("a day drawn in two grids is focused in its own month", () => {
    expect(press("2022-04-30", "ArrowRight", { numberOfColumns: 2 })).toEqual({
      date: "2022-05-01",
      column: 1,
    });
    expect(press("2022-05-01", "ArrowLeft", { numberOfColumns: 2 })).toEqual({
      date: "2022-04-30",
      column: 0,
    });
  });

  test("an arrow passes disabled days, also on the next page", () => {
    const isDisabled = nothingHere("2022-05-02", "2022-05-04");
    expect(press("2022-05-01", "ArrowRight", { isDisabled })).toEqual({
      date: "2022-05-05",
      column: 0,
      turn: nextMonth,
    });
  });

  test("focus stays when the page cannot turn, the bound is passed, or the next page has nothing to focus", () => {
    const stays: Partial<DayView>[] = [
      { canTurn: () => false },
      { maxDate: "2022-05-01" },
      { isDisabled: nothingHere("2022-05-02", "2022-07-01") },
      { isDisabled: (date) => date > "2022-05-01" },
      { columnsToScroll: 3 },
    ];
    expect(stays.map((view) => press("2022-05-01", "ArrowRight", view))).toEqual(
      Array.from({ length: stays.length }),
    );
  });

  test("an arrow goes past any number of disabled days on the pages shown", () => {
    const isDisabled = nothingHere("2022-04-02", "2022-08-19");
    expect(press("2022-04-01", "ArrowRight", { numberOfColumns: 5, isDisabled })).toEqual({
      date: "2022-08-20",
      column: 4,
    });
  });

  test("up and down go from week to week, to the first grid that draws it, and turn the page", () => {
    const move = (from: string, key: string, view: Partial<DayView> = {}) => {
      const command = weekCommandOf(key);
      return (
        command &&
        moveFromDay({ date: from, column: 0 }, command, viewOf({ controls: "weeks", ...view }))
      );
    };
    expect(move("2022-04-11", "ArrowDown")).toEqual({ date: "2022-04-18", column: 0 });
    expect(move("2022-04-25", "ArrowDown")).toEqual({
      date: "2022-05-02",
      column: 0,
      turn: nextMonth,
    });
    expect(
      move("2022-04-25", "ArrowDown", { numberOfColumns: 2, consistentWeeks: true })?.column,
    ).toBe(0);
    expect(
      move("2022-04-11", "ArrowDown", { isDisabled: (first) => first === "2022-04-18" })?.date,
    ).toBe("2022-04-25");
    expect(move("2022-03-28", "ArrowUp", { minDate: "2022-03-23" })).toEqual({
      date: "2022-03-21",
      column: 0,
      turn: previousMonth,
    });
    expect(move("2022-03-28", "ArrowUp", { minDate: "2022-03-28" })).toBeUndefined();
  });

  test("an arrow takes the first enabled day on its way, on the pages shown or the next", async (context) => {
    await assertProperty(
      context,
      fc.property(
        dates,
        fc.record({
          numberOfColumns: fc.integer({ min: 1, max: 3 }),
          firstDayOfWeek: daysOfWeek,
          consistentWeeks: fc.boolean(),
          hideOutsideDates: fc.boolean(),
        }),
        fc.constantFrom(-7, -1, 1, 7),
        fc.nat({ max: 90 }),
        fc.array(fc.boolean(), { minLength: 41, maxLength: 41 }),
        fc.boolean(),
        (date, options, days, offset, disabled, canTurn) => {
          const { numberOfColumns, hideOutsideDates } = options;
          const drawnFrom = (shown: string) =>
            new Set(
              Array.from({ length: numberOfColumns }, (_, column) =>
                addPeriods(shown, column, "month"),
              ).flatMap((month) =>
                monthWeeks(month, options)
                  .flat()
                  .filter((day) => !hideOutsideDates || isSamePeriod(day, month, "month")),
              ),
            );
          const drawn = drawnFrom(date);
          const from = [...drawn][offset % drawn.size];
          const isDisabled = (day: string) => disabled[Math.abs(dayNumber(day)) % 41];
          const showing = addPeriods(date, Math.sign(days) * numberOfColumns, "month");
          const turned = canTurn ? drawnFrom(showing) : new Set<string>();
          const passed = Array.from({ length: 200 }, (_, step) =>
            writtenDay(dayNumber(from) + (step + 1) * days),
          );
          const beyond = passed.findIndex((day) => !drawn.has(day));
          const inOrder = [
            ...passed.slice(0, beyond),
            ...passed.slice(beyond, beyond + passed.slice(beyond).findIndex((d) => !turned.has(d))),
          ];
          const wanted = inOrder.find((day) => !isDisabled(day));

          const move = moveFromDay(
            { date: from, column: 0 },
            { kind: "step", days },
            viewOf({ date, ...options, isDisabled, canTurn: () => canTurn }),
          );

          expect(move?.date).toBe(wanted);
          expect(move?.turn).toEqual(
            wanted === undefined || drawn.has(wanted)
              ? undefined
              : { to: days < 0 ? "previous" : "next", showing },
          );
        },
      ),
    );
  });

  test("Home and End go to the first and the last enabled day of the week on the page", () => {
    expect(press("2022-04-13", "Home")).toEqual({ date: "2022-04-11", column: 0 });
    expect(press("2022-04-13", "End")).toEqual({ date: "2022-04-17", column: 0 });
    expect(press("2022-04-13", "Home", { firstDayOfWeek: 0 })?.date).toBe("2022-04-10");
    expect(press("2022-04-11", "Home")).toBeUndefined();
    expect(press("2022-04-02", "Home")).toEqual({ date: "2022-03-28", column: 0 });
    expect(press("2022-04-02", "Home", { hideOutsideDates: true })?.date).toBe("2022-04-01");
    const isDisabled = nothingHere("2022-04-15", "2022-04-30");
    expect(press("2022-04-13", "End", { isDisabled })?.date).toBe("2022-04-14");
    expect(press("2022-04-14", "End", { isDisabled })).toBeUndefined();
  });

  test("PageDown and PageUp go to the same day of the month beside, with Shift of the year beside", () => {
    expect(press("2022-04-13", "PageDown")).toEqual({
      date: "2022-05-13",
      column: 0,
      turn: nextMonth,
    });
    expect(press("2022-04-13", "PageUp")).toEqual({
      date: "2022-03-13",
      column: 0,
      turn: previousMonth,
    });
    expect(press("2022-04-13", "PageDown", {}, true)).toEqual({
      date: "2023-04-13",
      column: 0,
      turn: { to: "next", showing: "2023-04-11" },
    });
    expect(press("2022-04-13", "PageUp", {}, true)?.date).toBe("2021-04-13");
    expect(press("2022-03-31", "PageDown", { date: "2022-03-01" })?.date).toBe("2022-04-30");
  });

  test("a page key turns nothing for a month that is shown", () => {
    expect(press("2022-04-13", "PageDown", { numberOfColumns: 2 })).toEqual({
      date: "2022-05-13",
      column: 1,
    });
  });

  test("a page key on a day outside its month counts from the page that draws the day", () => {
    expect(press("2022-05-01", "PageDown")).toEqual({
      date: "2022-05-01",
      column: 0,
      turn: nextMonth,
    });
    expect(press("2022-05-01", "PageUp")?.date).toBe("2022-03-01");
    expect(press("2026-02-23", "PageUp", { date: "2026-03-01" })).toEqual({
      date: "2026-02-23",
      column: 0,
      turn: { to: "previous", showing: "2026-02-01" },
    });
    expect(press("2022-03-31", "PageDown", { date: "2022-04-11" })?.date).toBe("2022-05-31");
    expect(press("2022-05-01", "PageDown", {}, true)?.date).toBe("2023-04-01");
    expect(press("2022-05-01", "PageDown", { numberOfColumns: 2 })).toEqual({
      date: "2022-05-01",
      column: 1,
    });
  });

  test("a page key takes the nearest enabled day when the one it asks for is disabled", () => {
    const after = (last: string) => (day: string) => day > last;
    expect(press("2022-04-13", "PageDown", { isDisabled: after("2022-05-05") })?.date).toBe(
      "2022-05-05",
    );
    expect(
      press("2022-04-13", "PageDown", { isDisabled: nothingHere("2022-05-10", "2022-05-20") })
        ?.date,
    ).toBe("2022-05-21");
    expect(press("2022-04-13", "PageDown", { isDisabled: after("2022-04-13") })).toBeUndefined();
    expect(press("2022-04-13", "PageDown", { canTurn: () => false })).toBeUndefined();
  });

  test("a page key from an outside day never turns to the other side", () => {
    const isDisabled = nothingHere("2022-04-01", "2022-05-31");
    expect(press("2022-03-28", "PageDown", { isDisabled })).toEqual({
      date: "2022-03-31",
      column: 0,
    });
    const before = nothingHere("2022-03-01", "2022-04-30");
    expect(press("2022-05-08", "PageUp", { isDisabled: before, consistentWeeks: true })).toEqual({
      date: "2022-05-01",
      column: 0,
    });
  });

  test("Home, End and the page keys only ever go to an enabled day that is then shown", async (context) => {
    await assertProperty(
      context,
      fc.property(
        dates,
        fc.integer({ min: 1, max: 3 }),
        daysOfWeek,
        fc.nat({ max: 41 }),
        fc.constantFrom<DayCommand>(
          { kind: "week-edge", edge: "start" },
          { kind: "week-edge", edge: "end" },
          { kind: "page", to: "previous", period: "month" },
          { kind: "page", to: "next", period: "month" },
          { kind: "page", to: "previous", period: "year" },
          { kind: "page", to: "next", period: "year" },
        ),
        fc.array(fc.boolean(), { minLength: 41, maxLength: 41 }),
        (date, numberOfColumns, firstDayOfWeek, day, command, disabled) => {
          const consistentWeeks = true;
          const from = monthWeeks(date, { firstDayOfWeek, consistentWeeks }).flat()[day];
          const isDisabled = (each: string) => disabled[Math.abs(dayNumber(each)) % 41];
          const move = moveFromDay(
            { date: from, column: 0 },
            command,
            viewOf({ date, numberOfColumns, firstDayOfWeek, consistentWeeks, isDisabled }),
          );
          if (move === undefined) return;
          const isForward =
            command.kind === "page"
              ? command.to === "next"
              : "edge" in command && command.edge === "end";
          const isSameDay = command.kind === "page" && move.date === from;
          const month = addPeriods(move.turn?.showing ?? date, move.column, "month");

          expect(isDisabled(move.date)).toBe(false);
          expect(isSameDay || move.date > from === isForward).toBe(true);
          expect(monthWeeks(month, { firstDayOfWeek, consistentWeeks }).flat()).toContain(
            move.date,
          );
          if (command.kind === "week-edge") {
            expect(startOfWeek(move.date, firstDayOfWeek)).toBe(startOfWeek(from, firstDayOfWeek));
          } else if (move.turn !== undefined) {
            expect(isSamePeriod(move.date, month, "month")).toBe(true);
            expect(move.turn.showing > date).toBe(isForward);
            if (command.kind === "page" && command.period === "month") {
              expect(move.turn.showing).toBe(addPeriods(date, isForward ? 1 : -1, "month"));
            }
          }
        },
      ),
    );
  });
});
