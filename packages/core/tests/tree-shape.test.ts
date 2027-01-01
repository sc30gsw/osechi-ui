import { expect, test } from "vite-plus/test";
import type { TreeNodeData } from "#/src/tree-data.ts";
import {
  allLeavesOf,
  checkedLeavesOf,
  checkedStatusesOf,
  hasSameShape,
  indexOf,
  leavesUnder,
  pathTo,
  shapeOf,
  waitsForChildren,
  withEveryNode,
} from "#/src/tree-shape.ts";

const node = (value: string, more: Partial<TreeNodeData> = {}): TreeNodeData => ({
  value,
  label: value,
  ...more,
});

const files = shapeOf([
  node("src", {
    children: [node("parts", { children: [node("button"), node("card")] }), node("index")],
  }),
  node("readme"),
]);
const index = indexOf(files);

test("a node waits for its children only when it has some and they are not in the data", () => {
  const waits = (more: Partial<TreeNodeData>) => shapeOf([node("a", more)]).map(waitsForChildren);
  expect(waits({ hasChildren: true })).toEqual([true]);
  expect(waits({ hasChildren: true, children: [] })).toEqual([false]);
  expect(waits({})).toEqual([false]);
});

test("two trees have the same shape when they hold the same nodes in the same places, whatever they show", () => {
  const isSame = (one: TreeNodeData[], other: TreeNodeData[]) =>
    hasSameShape(shapeOf(one), shapeOf(other));
  const tree = [node("a", { children: [node("b")] }), node("c")];
  expect(isSame(tree, [node("a", { label: 1, children: [node("b")] }), node("c")])).toBe(true);
  expect(isSame(tree, [node("a", { children: [node("b")] })])).toBe(false);
  expect(isSame(tree, [node("a", { children: [node("b")] }), node("d")])).toBe(false);
  expect(isSame(tree, [node("a", { children: [node("d")] }), node("c")])).toBe(false);
  expect(isSame([node("a")], [node("a", { hasChildren: true })])).toBe(false);
  expect(isSame([node("a")], [node("a", { children: [] })])).toBe(false);
  expect(isSame([node("a", { children: [] })], [node("a")])).toBe(false);
});

test("the path to a node names every node from the top, and a value that is there twice is the first", () => {
  expect(pathTo(index, "button")).toEqual(["src", "parts", "button"]);
  expect(pathTo(index, "readme")).toEqual(["readme"]);
  expect(pathTo(index, "nowhere")).toBeNull();
  const twice = indexOf(shapeOf([node("b"), node("a", { children: [node("b")] })]));
  expect(pathTo(twice, "b")).toEqual(["b"]);
});

test("a node stands for the nodes without children in it, and a value that the data lacks for itself once checked", () => {
  expect(allLeavesOf(files)).toEqual(["button", "card", "index", "readme"]);
  expect(leavesUnder(index, "src")).toEqual(["button", "card", "index"]);
  expect(leavesUnder(index, "nowhere")).toEqual([]);
  expect(checkedLeavesOf(index, ["parts", "card", "nowhere"])).toEqual([
    "button",
    "card",
    "nowhere",
  ]);
});

test("an expanded state that lacks a node gets it closed, and one that lacks none is given back", () => {
  const whole = withEveryNode({ src: true }, index);
  expect(whole).toEqual({
    src: true,
    parts: false,
    button: false,
    card: false,
    index: false,
    readme: false,
  });
  expect(withEveryNode(whole, index)).toBe(whole);
});

test("a node is checked when everything in it is, partly when some of it is, and not told of when nothing is", () => {
  const leaf = { checked: true, indeterminate: false, hasChildren: false };
  const all = { checked: true, indeterminate: false, hasChildren: true };
  const some = { checked: false, indeterminate: true, hasChildren: true };
  expect(checkedStatusesOf(files, [])).toEqual([]);
  expect(checkedStatusesOf(files, ["button", "card"])).toEqual([
    { ...leaf, value: "button" },
    { ...leaf, value: "card" },
    { ...all, value: "parts" },
    { ...some, value: "src" },
  ]);
  expect(checkedStatusesOf(files, ["card", "index"])).toEqual([
    { ...leaf, value: "card" },
    { ...some, value: "parts" },
    { ...leaf, value: "index" },
    { ...some, value: "src" },
  ]);
});
