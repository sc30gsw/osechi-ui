export type RovingOrientation = "horizontal" | "vertical" | "both";

export type RovingDirection = "ltr" | "rtl";

type RovingLayout = {
  orientation: RovingOrientation;
  direction: RovingDirection;
  loop: boolean;
  columns: number;
};

type RovingItems = { total: number; isDisabled: (index: number) => boolean };

type ListMove = "next" | "previous";

type GridMove = "nextInRow" | "previousInRow" | "below" | "above" | "firstInRow" | "lastInRow";

type RovingMove = ListMove | GridMove | "first" | "last";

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

function targetInList(
  move: ListMove,
  from: number,
  items: RovingItems,
  loop: boolean,
): number | undefined {
  const after = items.total - 1 - from;
  const walk = (start: number, by: number, count: number) =>
    firstEnabledOf(items, start, by, count);
  if (move === "next") return walk(from + 1, 1, after) ?? (loop ? walk(0, 1, from) : undefined);
  return walk(from - 1, -1, from) ?? (loop ? walk(items.total - 1, -1, after) : undefined);
}

function targetInGrid(
  move: GridMove,
  from: number,
  items: RovingItems,
  columns: number,
): number | undefined {
  const column = from % columns;
  const start = from - column;
  const length = Math.min(columns, items.total - start);
  const rowsBelow = Math.ceil((items.total - start) / columns) - 1;
  const walks: Record<GridMove, [start: number, by: number, count: number]> = {
    nextInRow: [from + 1, 1, length - 1 - column],
    previousInRow: [from - 1, -1, column],
    below: [from + columns, columns, rowsBelow],
    above: [from - columns, -columns, start / columns],
    firstInRow: [start, 1, length],
    lastInRow: [start + length - 1, -1, length],
  };
  return firstEnabledOf(items, ...walks[move]);
}

export function targetOf(
  move: RovingMove,
  from: number,
  items: RovingItems,
  layout: { loop: boolean; columns: number },
): number {
  if (move === "first") return firstEnabled(items);
  if (move === "last") return lastEnabled(items);
  if (move === "next" || move === "previous") {
    return targetInList(move, from, items, layout.loop) ?? from;
  }
  return targetInGrid(move, from, items, layout.columns) ?? from;
}

export function settledIndex(index: number, items: RovingItems): number {
  if (items.total === 0) return index;
  if (index >= items.total) return lastEnabled(items);
  if (index < 0) return firstEnabled(items);
  return items.isDisabled(index) ? firstEnabled(items) : index;
}
