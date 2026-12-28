import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { moveInList } from "#/src/internal-list-focus.ts";
import { addPeriods, isSamePeriod, periodStart } from "#/src/internal-periods.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { dates } from "#/tests/support/dates.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

type ListView = Parameters<typeof moveInList>[2];

function listOf(view: Partial<ListView> & Pick<ListView, "date" | "period">): ListView {
  return { isDisabled: () => false, canTurn: () => true, ...view };
}

const monthsPerStep = {
  month: { left: -1, right: 1, up: -3, down: 3 },
  quarter: { left: -3, right: 3, up: -12, down: 12 },
} as const;

onEveryTemporal(() => {
  test("an arrow goes to the control beside, above or below", () => {
    const months = listOf({ date: "2022-05-17", period: "month" });
    expect(moveInList("2022-05-01", "left", months)).toEqual({ date: "2022-04-01", column: 0 });
    expect(moveInList("2022-05-01", "right", months)).toEqual({ date: "2022-06-01", column: 0 });
    expect(moveInList("2022-05-01", "up", months)).toEqual({ date: "2022-02-01", column: 0 });
    expect(moveInList("2022-05-01", "down", months)).toEqual({ date: "2022-08-01", column: 0 });
    expect(moveInList("2022-03-01", "right", months)).toEqual({ date: "2022-04-01", column: 0 });
  });

  test("an arrow goes on to the list beside", () => {
    const quarters = listOf({ date: "2022-05-17", period: "quarter", numberOfColumns: 2 });
    expect(moveInList("2022-10-01", "right", quarters)).toEqual({ date: "2023-01-01", column: 1 });
    expect(moveInList("2022-04-01", "down", quarters)).toEqual({ date: "2023-04-01", column: 1 });
    expect(moveInList("2023-04-01", "up", quarters)).toEqual({ date: "2022-04-01", column: 0 });
  });

  test("up and down pass the row that is too short for their column", () => {
    const decade = listOf({ date: "2022-05-17", period: "year", numberOfColumns: 2 });
    expect(moveInList("2027-01-01", "down", decade)).toEqual({ date: "2031-01-01", column: 1 });
    expect(moveInList("2026-01-01", "down", decade)).toEqual({ date: "2029-01-01", column: 0 });
    expect(moveInList("2032-01-01", "up", decade)).toEqual({ date: "2028-01-01", column: 0 });
    expect(moveInList("2030-01-01", "up", decade)).toEqual({ date: "2029-01-01", column: 0 });
  });

  test("an arrow past the last list turns the page and enters on the side it comes from", () => {
    const decade = listOf({ date: "2022-05-17", period: "year" });
    const onward = { to: "next", showing: "2032-05-17" };
    const back = { to: "previous", showing: "2012-05-17" };
    expect(moveInList("2029-01-01", "right", decade)?.turn).toEqual(onward);
    expect(moveInList("2029-01-01", "right", decade)?.date).toBe("2030-01-01");
    expect(moveInList("2028-01-01", "down", decade)?.date).toBe("2032-01-01");
    expect(moveInList("2020-01-01", "left", decade)).toEqual({
      date: "2019-01-01",
      column: 0,
      turn: back,
    });
    expect(moveInList("2021-01-01", "up", decade)?.date).toBe("2017-01-01");
  });

  test("a page turned by columnsToScroll is entered where it is", () => {
    const months = listOf({ date: "2022-05-17", period: "month", columnsToScroll: 3 });
    expect(moveInList("2022-12-01", "right", months)).toEqual({
      date: "2025-01-01",
      column: 0,
      turn: { to: "next", showing: "2025-05-17" },
    });
  });

  test("an arrow goes on past a list that stays on the page when it turns", () => {
    const beside = { date: "2022-05-17", numberOfColumns: 2, columnsToScroll: 1 };
    const months = listOf({ ...beside, period: "month" });
    expect(moveInList("2023-12-01", "right", months)).toEqual({
      date: "2024-01-01",
      column: 1,
      turn: { to: "next", showing: "2023-05-17" },
    });
    expect(moveInList("2023-12-01", "down", months)?.date).toBe("2024-03-01");
    expect(moveInList("2022-01-01", "left", months)).toEqual({
      date: "2021-12-01",
      column: 0,
      turn: { to: "previous", showing: "2021-05-17" },
    });
    const quarters = listOf({ ...beside, period: "quarter" });
    expect(moveInList("2023-10-01", "down", quarters)?.date).toBe("2024-10-01");
    const years = listOf({ ...beside, period: "year" });
    expect(moveInList("2039-01-01", "right", years)?.date).toBe("2040-01-01");
  });

  test("an arrow from a date that no control of the list holds goes nowhere", () => {
    const months = listOf({ date: "2022-05-17", period: "month" });
    expect(moveInList("2022-05-17", "right", months)).toBeUndefined();
  });

  test("focus stays when the page cannot turn, or the next one has nothing to focus", () => {
    const months = listOf({ date: "2022-05-17", period: "month" });
    expect(moveInList("2022-12-01", "right", { ...months, canTurn: () => false })).toBeUndefined();
    const isDisabled = (date: string) => date > "2022-12-31";
    expect(moveInList("2022-12-01", "right", { ...months, isDisabled })).toBeUndefined();
  });

  test("an arrow takes the first enabled month or quarter on its way, on the pages shown or the next", async (context) => {
    await assertProperty(
      context,
      fc.property(
        dates,
        fc.constantFrom("month", "quarter"),
        fc.constantFrom("left", "right", "up", "down"),
        fc.integer({ min: 1, max: 3 }),
        fc.nat({ max: 11 }),
        fc.array(fc.boolean(), { minLength: 96, maxLength: 96 }),
        fc.boolean(),
        (date, period, direction, numberOfColumns, offset, disabled, canTurn) => {
          const year = periodStart(date, "year");
          const from = periodStart(addPeriods(year, offset, "month"), period);
          const steps = monthsPerStep[period][direction];
          const isDisabled = (each: string) =>
            disabled[(Number(each.slice(0, 4)) * 12 + Number(each.slice(5, 7))) % 96];
          const yearsFrom = (each: string) => Number(each.slice(0, 4)) - Number(year.slice(0, 4));
          const pageOf = (each: string) => Math.floor(yearsFrom(each) / numberOfColumns);
          const passed = Array.from({ length: 84 }, (_, step) =>
            addPeriods(from, (step + 1) * steps, "month"),
          );
          const wanted = passed.find(
            (each) => Math.abs(pageOf(each)) <= (canTurn ? 1 : 0) && !isDisabled(each),
          );

          const move = moveInList(from, direction, {
            date,
            period,
            numberOfColumns,
            isDisabled,
            canTurn: () => canTurn,
          });

          expect(move?.date).toBe(wanted);
          if (move === undefined) return;
          const shown = addPeriods(move.turn?.showing ?? date, move.column, "year");
          expect(isSamePeriod(shown, move.date, "year")).toBe(true);
          expect(move.turn !== undefined).toBe(pageOf(move.date) !== 0);
        },
      ),
    );
  });
});
