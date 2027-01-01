import type { TreeDragDropPayload, TreeDragDropPosition } from "#/packages/core/src/tree-data.ts";
import {
  type TreeMove,
  treeMoveAfter,
  treeMoveDrops,
  treeMoveFrom,
} from "#/packages/core/src/tree-move-states.ts";

type Row = 1 | 2 | 3 | 4;
type Place = 0 | Row;
type Arrow = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";

const none = 0;

const rows = [
  { value: "1", level: 1, hasChildren: true },
  { value: "2", level: 2, hasChildren: false },
  { value: "3", level: 2, hasChildren: false },
  { value: "4", level: 1, hasChildren: true },
];

const refusedBy = {
  everything: undefined,
  nothingInside: "inside",
  nothingAfter: "after",
} as const;

type Spot = readonly [gap: number, depth: number, target: Row, position: TreeDragDropPosition];

const spots: Readonly<Record<Row, readonly Spot[]>> = {
  1: [
    [0, 1, 4, "before"],
    [1, 1, 4, "after"],
    [1, 2, 4, "inside"],
  ],
  2: [
    [0, 1, 1, "before"],
    [1, 2, 3, "before"],
    [2, 1, 4, "before"],
    [2, 2, 3, "after"],
    [3, 1, 4, "after"],
    [3, 2, 4, "inside"],
  ],
  3: [
    [0, 1, 1, "before"],
    [1, 2, 2, "before"],
    [2, 1, 4, "before"],
    [2, 2, 2, "after"],
    [3, 1, 4, "after"],
    [3, 2, 4, "inside"],
  ],
  4: [
    [0, 1, 1, "before"],
    [1, 2, 2, "before"],
    [2, 2, 3, "before"],
    [3, 1, 1, "after"],
    [3, 2, 3, "after"],
  ],
};

let policy!: keyof typeof refusedBy;
let moved: Place = none;
let gap = 0;
let depth = 0;
let target: Place = none;
let position: "none" | TreeDragDropPosition = "none";
let dropped: [] | [Place, Place, TreeDragDropPosition] = [];

const placeOf = (value: string | undefined) => Number(value ?? none) as Place;

const allows = (to: Pick<TreeDragDropPayload, "position">) => to.position !== refusedBy[policy];

const isStart = () => moved !== none && gap === moved - 1 && depth === rows[gap].level;

const rowsLeft = () => (moved === 1 ? 1 : 3);

const moveNow = (): TreeMove => ({
  value: `${moved}`,
  slot: { gap, depth },
  mark: position === "none" ? null : { draggedNode: `${moved}`, targetNode: `${target}`, position },
});

const hold = (move: TreeMove) => {
  moved = placeOf(move.value);
  gap = move.slot.gap;
  depth = move.slot.depth;
  target = placeOf(move.mark?.targetNode);
  position = move.mark?.position ?? "none";
  dropped = [];
};

const underItsOtherName = ([atGap, atDepth, node, at]: Spot): Spot =>
  policy === "nothingAfter" && at === "after" && atDepth === 2
    ? [atGap, atDepth, 1, "inside"]
    : [atGap, atDepth, node, at];

const spotsOf = (row: Row) =>
  spots[row]
    .map(underItsOtherName)
    .filter(
      ([atGap, atDepth, , at]) =>
        allows({ position: at }) || (atGap === row - 1 && atDepth === rows[atGap].level),
    );

const spotAfter = (row: Row, key: Arrow | "Home" | "End", at: { gap: number; depth: number }) => {
  const free = spotsOf(row);
  if (key === "ArrowRight") return free.find(([to, level]) => to === at.gap && level > at.depth);
  if (key === "ArrowLeft") return free.findLast(([to, level]) => to === at.gap && level < at.depth);
  const goesUp = key === "ArrowUp" || key === "Home";
  const beyond = free.filter(([to]) => (goesUp ? to < at.gap : to > at.gap));
  const nearest = key === "ArrowUp" || key === "End" ? beyond.at(-1) : beyond.at(0);
  return beyond.find(([to, level]) => to === nearest?.[0] && level === at.depth) ?? nearest;
};

const goesTo = (spot: Spot | undefined, had: TreeMove) => {
  const [toGap, toDepth, node, at] = spot ?? [had.slot.gap, had.slot.depth, none, "none"];
  const marked =
    spot === undefined
      ? `${had.mark?.targetNode ?? none} ${had.mark?.position ?? "none"}`
      : `${node} ${at}`;
  if (gap !== toGap || depth !== toDepth || `${target} ${position}` !== marked) {
    throw new Error("aKeyGoesToTheNextFreePlaceAndMarksIt");
  }
};

const dropsNothing = () => {
  if (dropped.length > 0) throw new Error("onlyEnterDrops");
};

const finish = () => {
  moved = none;
  gap = 0;
  depth = 0;
  target = none;
  position = "none";
  dropped = [];
};

export const pickUp = (row: Row, key: Arrow) => {
  if (moved !== none) return;
  const start = treeMoveFrom(rows, `${row}`);
  if (start === undefined) throw new Error("everyNodeCanBePickedUp");
  hold(treeMoveAfter(start, key, rows, allows));
  goesTo(spotAfter(row, key, { gap: row - 1, depth: rows[row - 1].level }), start);
  dropsNothing();
};

export const press = (key: Arrow | "Home" | "End") => {
  if (moved === none) return;
  const had = moveNow();
  const spot = spotAfter(moved, key, { gap, depth });
  hold(treeMoveAfter(had, key, rows, allows));
  goesTo(spot, had);
  dropsNothing();
};

export const escape = () => {
  if (moved === none) return;
  finish();
  dropsNothing();
};

export const leave = () => {
  if (moved === none) return;
  finish();
  dropsNothing();
};

export const enter = () => {
  if (moved === none) return;
  const had = { moved, target, position, isStart: isStart() };
  const payload = treeMoveDrops(moveNow(), rows, allows);
  finish();
  if (payload === null && !had.isStart) throw new Error("aMovedNodeIsDroppedWhereItIsMarked");
  if (payload === null) return;
  dropped = [placeOf(payload.draggedNode), placeOf(payload.targetNode), payload.position];
  if (had.isStart) throw new Error("aMoveThatEndsWhereItBeganChangesNothing");
  if (dropped[0] !== had.moved || dropped[1] !== had.target || dropped[2] !== had.position) {
    throw new Error("aDropGoesWhereTheMarkWas");
  }
};

export const aNodeNeverGoesIntoItself = () =>
  target === none || (target !== moved && !(moved === 1 && target < 4));

export const aMarkNeedsAMovedNode = () => target === none || moved !== none;

export const aSlotIsOnTheTree = () =>
  moved === none || (gap >= 0 && gap <= rowsLeft() && depth >= 1 && depth <= 3);

export const onlyAnAllowedPlaceIsDroppedOn = () =>
  dropped.length === 0 || allows({ position: dropped[2] });
