import { type Direction, type FocusMove } from "#/src/internal-arrows.ts";
import { comparePeriods } from "#/src/internal-bounds.ts";
import { type ListedPeriod, listRows, lists } from "#/src/internal-lists.ts";
import {
  pageDates,
  pagesPerTurn,
  type ShownPages,
  type Turn,
  turnedDate,
} from "#/src/internal-pages.ts";
import { type DateStringValue } from "#/src/types.ts";

type ListView = ShownPages & {
  readonly period: ListedPeriod;
  readonly isDisabled: (date: DateStringValue) => boolean;
  readonly canTurn: (turn: Turn) => boolean;
};

type Placed = { readonly date: DateStringValue; readonly column: number };

export function moveInList(
  from: DateStringValue,
  direction: Direction,
  view: ListView,
): FocusMove | undefined {
  const turn = direction === "down" || direction === "right" ? "next" : "previous";
  const isVertical = direction === "up" || direction === "down";
  const row = listRows(from, view.period).find((dates) => dates.includes(from));
  if (row === undefined) return undefined;
  const cell = row.indexOf(from);

  function pathFrom(date: DateStringValue): readonly Placed[] {
    const passed = pageDates(date, lists[view.period].page, view.numberOfColumns).flatMap(
      (page, column) =>
        listRows(page, view.period)
          .flatMap((dates) => (isVertical ? dates.slice(cell, cell + 1) : dates))
          .map((control) => ({ date: control, column })),
    );
    return turn === "next" ? passed : passed.toReversed();
  }
  const isEnabled = ({ date }: Placed) => !view.isDisabled(date);

  const shown = pathFrom(view.date);
  const next = shown.slice(shown.findIndex(({ date }) => date === from) + 1).find(isEnabled);
  if (next !== undefined) return next;
  if (!view.canTurn(turn)) return undefined;
  const showing = turnedDate(turn, view, lists[view.period].page);
  const entered = pathFrom(showing).find(
    (placed) =>
      comparePeriods(placed.date, from, view.period) * pagesPerTurn[turn] > 0 && isEnabled(placed),
  );
  return entered && { ...entered, turn: { to: turn, showing } };
}
