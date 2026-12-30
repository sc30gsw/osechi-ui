import type { TreeDragDropPosition } from "#/packages/core/src/tree-data.ts";
import {
  noTreeDrag,
  type TreeDrag,
  treeDragAfter,
  type TreeDragEvent,
  treeDropOn,
} from "#/packages/core/src/tree-drag-states.ts";

type Row = 1 | 2 | 3;
type Place = 0 | Row;

const none = 0;

const placeOf = (value: string | null | undefined) => Number(value ?? none) as Place;

const fresh = noTreeDrag();

let byHandle!: boolean;
let handle = placeOf(fresh.handle);
let dragged = placeOf(fresh.dragged);
let target = placeOf(fresh.over?.value);
let position: "none" | TreeDragDropPosition = fresh.over?.position ?? "none";
let dropped: [] | [Place, Place, TreeDragDropPosition] = [];

const valueOf = (place: Place) => (place === none ? null : `${place}`);

const isCarried = (row: Place) => row === dragged || (dragged === 1 && row === 2);

const dragNow = (): TreeDrag => ({
  handle: valueOf(handle),
  dragged: valueOf(dragged),
  over: position === "none" ? null : { value: `${target}`, position },
});

type Drag = {
  handle: Place;
  dragged: Place;
  target: Place;
  position: "none" | TreeDragDropPosition;
};

const unmarked = { target: none, position: "none" } as const;

const nothingHeld = { handle: none, dragged: none, ...unmarked } as const;

const take = (event: TreeDragEvent, changes: Partial<Drag>, rule: string) => {
  const had = { handle, dragged };
  const wanted = { handle, dragged, target, position, ...changes };
  const next = treeDragAfter(dragNow(), event);
  handle = placeOf(next.handle);
  dragged = placeOf(next.dragged);
  target = placeOf(next.over?.value);
  position = next.over?.position ?? "none";
  dropped = [];
  if (byHandle && dragged !== none && dragged !== had.dragged && dragged !== had.handle) {
    throw new Error("aHandledNodeStartsByItsHandle");
  }
  if (
    handle !== wanted.handle ||
    dragged !== wanted.dragged ||
    target !== wanted.target ||
    position !== wanted.position
  ) {
    throw new Error(rule);
  }
};

const goOver = (row: Row, at: TreeDragDropPosition | "refused") => {
  const carried = dragged !== none && isCarried(row);
  const mark = at === "refused" ? unmarked : { target: row, position: at };
  take(
    { type: "over", value: `${row}`, position: at, carried },
    dragged === none || carried ? {} : mark,
    "aDraggedNodeMarksThePlaceItIsOver",
  );
};

export const grab = (row: Row) => {
  if (byHandle)
    take({ type: "grab", value: `${row}` }, { handle: row }, "aHandleIsHeldUntilItIsLetGo");
};

export const release = () => {
  if (handle !== none) take({ type: "release" }, { handle: none }, "aHandleIsHeldUntilItIsLetGo");
};

export const start = (row: Row) => {
  const starts = !byHandle || handle === row;
  take(
    { type: "start", value: `${row}`, byHandle },
    starts ? { dragged: row, ...unmarked } : {},
    "aNodeStartsWithNoMark",
  );
};

export const over = (row: Row) => {
  goOver(row, "before");
};

export const overTheEnd = (row: Row) => {
  goOver(row, row === 1 ? "inside" : "after");
};

export const refused = (row: Row) => {
  goOver(row, "refused");
};

export const leave = (row: Row) => {
  take(
    { type: "leave", value: `${row}` },
    target === row ? unmarked : {},
    "aMarkGoesWhenItsNodeIsLeft",
  );
};

export const drop = (row: Row) => {
  const had = { dragged, target, position };
  const payload = treeDropOn(dragNow(), `${row}`);
  take({ type: "drop" }, nothingHeld, "aDragThatEndsHoldsNothing");
  if ((payload !== undefined) !== (had.dragged !== none && had.target === row)) {
    throw new Error("aMarkedNodeTakesTheDropAndNoOther");
  }
  if (payload === undefined) return;
  dropped = [placeOf(payload.draggedNode), placeOf(payload.targetNode), payload.position];
  if (dropped[0] !== had.dragged || dropped[1] !== had.target || dropped[2] !== had.position) {
    throw new Error("aDropGoesWhereTheMarkWas");
  }
};

export const end = () => {
  take({ type: "end" }, nothingHeld, "aDragThatEndsHoldsNothing");
};

export const aPositionHasATarget = () => (target === none) === (position === "none");

export const aTargetNeedsADraggedNode = () => target === none || dragged !== none;

export const aNodeNeverGoesIntoItself = () => target === none || !isCarried(target);

export const aNewTreeDragsNothing = () => {
  const drag = noTreeDrag();
  return drag.handle === null && drag.dragged === null && drag.over === null;
};
