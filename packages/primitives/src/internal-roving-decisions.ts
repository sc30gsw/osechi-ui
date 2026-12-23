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

const arrows: Readonly<Record<string, { axis: "horizontal" | "vertical"; forward: boolean }>> =
  Object.freeze({
    ArrowRight: { axis: "horizontal", forward: true },
    ArrowLeft: { axis: "horizontal", forward: false },
    ArrowDown: { axis: "vertical", forward: true },
    ArrowUp: { axis: "vertical", forward: false },
  });

const gridMoves = {
  horizontal: { forward: "nextInRow", backward: "previousInRow" },
  vertical: { forward: "below", backward: "above" },
} as const;

const listMoves = { forward: "next", backward: "previous" } as const;

function arrowMove(key: string, layout: RovingLayout): RovingMove | undefined {
  if (!Object.hasOwn(arrows, key)) return undefined;
  const arrow = arrows[key];
  const grid = isGrid(layout.columns);
  if (!grid && layout.orientation !== "both" && layout.orientation !== arrow.axis) return undefined;
  const swapped = arrow.axis === "horizontal" && layout.direction === "rtl";
  const moves = grid ? gridMoves[arrow.axis] : listMoves;
  return moves[arrow.forward === swapped ? "backward" : "forward"];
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
