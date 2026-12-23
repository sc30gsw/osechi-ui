export type RovingOrientation = "horizontal" | "vertical" | "both";

export type RovingDirection = "ltr" | "rtl";

type RovingLayout = {
  orientation: RovingOrientation;
  direction: RovingDirection;
  loop: boolean;
  columns: number;
};

type RovingItems = { total: number; isDisabled: (index: number) => boolean };

type RovingMove =
  | "next"
  | "previous"
  | "nextInRow"
  | "previousInRow"
  | "below"
  | "above"
  | "firstInRow"
  | "lastInRow"
  | "first"
  | "last";

type Press = { key: string; ctrlKey: boolean };

function isGrid(columns: number): boolean {
  return columns > 0;
}

function arrowMove(key: string, layout: RovingLayout): RovingMove | undefined {
  const rtl = layout.direction === "rtl";
  const grid = isGrid(layout.columns);
  const horizontal = grid || layout.orientation !== "vertical";
  const vertical = grid || layout.orientation !== "horizontal";
  const forward = grid ? "nextInRow" : "next";
  const backward = grid ? "previousInRow" : "previous";
  if (key === "ArrowDown" && vertical) return grid ? "below" : "next";
  if (key === "ArrowUp" && vertical) return grid ? "above" : "previous";
  if (key === "ArrowRight" && horizontal) return rtl ? backward : forward;
  if (key === "ArrowLeft" && horizontal) return rtl ? forward : backward;
  return undefined;
}

function staysInRow(press: Press, columns: number): boolean {
  return isGrid(columns) && !press.ctrlKey;
}

export function moveOf(press: Press, layout: RovingLayout): RovingMove | undefined {
  if (press.key === "Home") return staysInRow(press, layout.columns) ? "firstInRow" : "first";
  if (press.key === "End") return staysInRow(press, layout.columns) ? "lastInRow" : "last";
  return arrowMove(press.key, layout);
}

function firstEnabledOf(
  items: RovingItems,
  start: number,
  by: number,
  count: number,
): number | undefined {
  for (let walked = 0; walked < count; walked += 1) {
    const index = start + walked * by;
    if (index < items.total && !items.isDisabled(index)) return index;
  }
  return undefined;
}

export function firstEnabled(items: RovingItems): number {
  return firstEnabledOf(items, 0, 1, items.total) ?? 0;
}

function lastEnabled(items: RovingItems): number {
  return firstEnabledOf(items, items.total - 1, -1, items.total) ?? 0;
}

function rowOf(from: number, columns: number, total: number) {
  const column = from % columns;
  const start = from - column;
  return { column, start, length: Math.min(columns, total - start) };
}

export function targetOf(
  move: RovingMove,
  from: number,
  items: RovingItems,
  layout: { loop: boolean; columns: number },
): number {
  const row = rowOf(from, layout.columns, items.total);
  const rowsBelow = Math.ceil((items.total - row.start) / layout.columns) - 1;
  const after = items.total - 1 - from;
  const walk = (start: number, by: number, count: number) =>
    firstEnabledOf(items, start, by, count);
  const wrapped = (start: number, by: number, count: number) =>
    layout.loop ? walk(start, by, count) : undefined;
  const targets: Record<RovingMove, () => number | undefined> = {
    next: () => walk(from + 1, 1, after) ?? wrapped(0, 1, from),
    previous: () => walk(from - 1, -1, from) ?? wrapped(items.total - 1, -1, after),
    nextInRow: () => walk(from + 1, 1, row.length - 1 - row.column),
    previousInRow: () => walk(from - 1, -1, row.column),
    below: () => walk(from + layout.columns, layout.columns, rowsBelow),
    above: () => walk(from - layout.columns, -layout.columns, row.start / layout.columns),
    firstInRow: () => walk(row.start, 1, row.length),
    lastInRow: () => walk(row.start + row.length - 1, -1, row.length),
    first: () => firstEnabled(items),
    last: () => lastEnabled(items),
  };
  return targets[move]() ?? from;
}

export function settledIndex(index: number, items: RovingItems): number {
  if (items.total === 0) return index;
  if (index >= items.total) return lastEnabled(items);
  return items.isDisabled(index) ? firstEnabled(items) : index;
}
