import { expect, test } from "vite-plus/test";
import { noTreeDrag, type TreeDrag, treeDragAfter } from "#/src/tree-drag-states.ts";
import { treeDropPosition } from "#/src/tree-drop-position.ts";
import { treeKeyStep, treeSelectionAfter } from "#/src/tree-key-states.ts";
import { notLoaded, treeLoadAfter } from "#/src/tree-load-states.ts";
import {
  type TreeMove,
  treeMoveAfter,
  treeMoveDrops,
  treeMoveFrom,
  type TreeMoveRow,
} from "#/src/tree-move-states.ts";
import type { TreeDragDropPayload } from "#/src/tree-data.ts";

test("nothing is marked while nothing is dragged, and a drag that ends holds nothing", () => {
  const still = noTreeDrag();
  const over = { type: "over", value: "a", position: "before", carried: false } as const;
  expect(treeDragAfter(still, over)).toBe(still);
  const dragged: TreeDrag = {
    dragged: "b",
    handle: "b",
    over: { value: "a", position: "before" },
  };
  expect(treeDragAfter(dragged, { type: "end" })).toEqual(still);
});

test("the half or the quarter of a row that the pointer is in says where a node goes", () => {
  const at = (y: number, hasChildren: boolean, expanded: boolean) =>
    treeDropPosition(y, 40, { hasChildren, expanded });
  expect([0, 19, 20, 40].map((y) => at(y, false, false))).toEqual([
    "before",
    "before",
    "after",
    "after",
  ]);
  expect([0, 19, 20, 40].map((y) => at(y, true, true))).toEqual([
    "before",
    "before",
    "inside",
    "inside",
  ]);
  expect([0, 9, 10, 30, 31, 40].map((y) => at(y, true, false))).toEqual([
    "before",
    "before",
    "inside",
    "inside",
    "after",
    "after",
  ]);
});

test("ArrowRight on a node without children stays, and a range without a start holds the node it reaches", () => {
  const row = (value: string) => ({ value, level: 1, hasChildren: false, expanded: false });
  expect(treeKeyStep("ArrowRight", [row("a"), row("b")], 0)).toBeUndefined();
  expect(
    treeSelectionAfter(
      { selected: [], anchor: null },
      { type: "range", value: "b", order: ["a", "b", "c"] },
      true,
    ),
  ).toEqual({ selected: ["b"], anchor: null });
});

test("a load ends as loaded, or as failed, and one that was invalidated meanwhile is asked for again", () => {
  expect(notLoaded()).toEqual({ status: "idle", stale: false });
  const loading = treeLoadAfter(notLoaded(), "request");
  expect(treeLoadAfter(loading, "resolve")).toEqual({ status: "loaded", stale: false });
  expect(treeLoadAfter(loading, "reject")).toEqual({ status: "failed", stale: false });
  const stale = treeLoadAfter(loading, "invalidate");
  expect(treeLoadAfter(stale, "resolve")).toEqual({ status: "idle", stale: true });
  const loaded = treeLoadAfter(loading, "resolve");
  expect(treeLoadAfter(loaded, "invalidate")).toEqual({ status: "idle", stale: true });
});

const row = (value: string, level: number, hasChildren = false): TreeMoveRow => ({
  value,
  level,
  hasChildren,
});

const allowed = () => true;
const nowhere = ({ position }: TreeDragDropPayload) => position === undefined;

function picked(rows: readonly TreeMoveRow[], value: string): TreeMove {
  const move = treeMoveFrom(rows, value);
  if (move === undefined) throw new Error(`the rows have no ${value}.`);
  return move;
}

const nested = [row("a", 1, true), row("b", 2, true), row("c", 3), row("d", 1)];

test("a node that the rows have not is not picked up, moved or dropped", () => {
  expect(treeMoveFrom(nested, "nowhere")).toBeUndefined();
  const gone: TreeMove = { value: "nowhere", slot: { gap: 1, depth: 1 }, mark: null };
  expect(treeMoveAfter(gone, "ArrowUp", nested, allowed)).toBe(gone);
  expect(treeMoveDrops(gone, nested, allowed)).toBeNull();
});

test("a node stays where no key takes it: past the end, beside nothing, where all is refused and for a key that moves none", () => {
  const last = picked(nested, "d");
  expect(treeMoveAfter(last, "ArrowDown", nested, allowed)).toBe(last);
  expect(treeMoveAfter(last, "PageUp", nested, allowed)).toBe(last);
  expect(treeMoveAfter(last, "ArrowUp", nested, nowhere)).toBe(last);
  const alone = picked([row("a", 1)], "a");
  expect(treeMoveAfter(alone, "ArrowRight", [row("a", 1)], allowed)).toBe(alone);
});

test("of two places equally near to its depth, a node goes to the one nearer to the top", () => {
  const rows = [row("p", 1, true), row("x", 2), row("a", 1, true), row("b", 2, true), row("c", 3)];
  const allows = ({ targetNode, position }: TreeDragDropPayload) =>
    targetNode !== "b" && !(targetNode === "a" && position === "inside");
  const moved = treeMoveAfter(picked(rows, "x"), "End", rows, allows);
  expect(moved.slot).toEqual({ gap: 4, depth: 1 });
  expect(moved.mark).toEqual({ draggedNode: "x", targetNode: "a", position: "after" });
});

test("a drop that is refused once the node is there, or back where it began, drops nothing", () => {
  const moved = treeMoveAfter(picked(nested, "d"), "Home", nested, allowed);
  const payload = { draggedNode: "d", targetNode: "a", position: "before" };
  expect(treeMoveDrops(moved, nested, allowed)).toEqual(payload);
  expect(treeMoveDrops(moved, nested, nowhere)).toBeNull();
  expect(treeMoveDrops(picked(nested, "d"), nested, allowed)).toBeNull();
});

test("a node on the move whose place went with the rows drops nowhere, and a key takes it to a place that is left", () => {
  const asks = ({ position }: TreeDragDropPayload) => position !== undefined;
  const moved = treeMoveAfter(
    picked([row("x", 1), ...nested], "x"),
    "End",
    [row("x", 1), ...nested],
    asks,
  );
  expect(moved.slot).toEqual({ gap: 4, depth: 1 });
  const left = [row("x", 1), row("a", 1)];
  expect(treeMoveDrops(moved, left, asks)).toBeNull();
  expect(treeMoveAfter(moved, "ArrowUp", left, asks).mark).toEqual({
    draggedNode: "x",
    targetNode: "a",
    position: "after",
  });
  const deep: TreeMove = { value: "x", slot: { gap: 1, depth: 3 }, mark: null };
  expect(treeMoveDrops(deep, left, asks)).toBeNull();
});
