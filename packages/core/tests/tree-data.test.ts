import { expect, test } from "vite-plus/test";
import {
  defaultTreeNodeFilter,
  filterTreeData,
  flattenTreeData,
  getTreeExpandedState,
  mergeAsyncChildren,
  moveTreeNode,
  type TreeDragDropPosition,
  type TreeNodeData,
} from "#/src/tree-data.ts";

const node = (value: string, children?: TreeNodeData[]): TreeNodeData => ({
  value,
  label: value,
  ...(children === undefined ? {} : { children }),
});

const remote: TreeNodeData = { value: "remote", label: "remote", hasChildren: true };
const button = node("button");
const card = node("card");
const parts = node("parts", [button, card]);
const index = node("index");
const src = node("src", [parts, index]);
const readme = node("readme");
const data = [src, readme, remote];

test("the expanded state opens the nodes it is given and closes every other, or opens all of them", () => {
  const closed = {
    src: false,
    parts: false,
    button: false,
    card: false,
    index: false,
    readme: false,
    remote: false,
  };
  expect(getTreeExpandedState(data, ["src", "parts"])).toEqual({
    ...closed,
    src: true,
    parts: true,
  });
  expect(getTreeExpandedState(data, [])).toEqual(closed);
  expect(Object.values(getTreeExpandedState(data, "*"))).toEqual(Array(7).fill(true));
});

test("the filter reads the label, or the value of a node whose label is no string, whatever the case and the spaces around the query", () => {
  expect(defaultTreeNodeFilter(" READ ", { value: "a", label: "The Readme" })).toBe(true);
  expect(defaultTreeNodeFilter("x", { value: "x", label: "Readme" })).toBe(false);
  expect(defaultTreeNodeFilter("x", { value: "x", label: 1 })).toBe(true);
  expect(defaultTreeNodeFilter("1", { value: "x", label: 1 })).toBe(false);
});

test("a filtered tree holds the nodes that match and those above them, and a match in which nothing matches keeps its children", () => {
  expect(filterTreeData(data, "button")).toEqual([node("src", [node("parts", [button])])]);
  expect(filterTreeData(data, "PARTS")).toEqual([node("src", [parts])]);
  expect(filterTreeData(data, "nowhere")).toEqual([]);
  expect(filterTreeData(data, "  ", () => false)).toBe(data);
});

test("children that came take the place of hasChildren, and only the nodes above them are new objects", () => {
  const tree = [node("far", [node("near", [remote]), readme]), src, readme];
  const merged = mergeAsyncChildren(tree, "remote", [button]);
  expect(merged).toEqual([
    node("far", [node("near", [node("remote", [button])]), readme]),
    src,
    readme,
  ]);
  expect(merged[1]).toBe(src);
  expect(merged[2]).toBe(readme);
  expect(mergeAsyncChildren(tree, "nowhere", [button])).toBe(tree);
});

const move = (draggedNode: string, position: TreeDragDropPosition, targetNode: string) =>
  moveTreeNode(data, { draggedNode, position, targetNode });

test("a node moves before, after or into another at any depth, and the rest of the tree stays as it was", () => {
  const withoutButton = node("parts", [card]);
  expect(move("readme", "before", "card")).toEqual([
    node("src", [node("parts", [button, readme, card]), index]),
    remote,
  ]);
  expect(move("button", "after", "index")).toEqual([
    node("src", [withoutButton, index, button]),
    readme,
    remote,
  ]);
  expect(move("button", "inside", "src")).toEqual([
    node("src", [withoutButton, index, button]),
    readme,
    remote,
  ]);
  expect(move("parts", "inside", "readme")).toEqual([
    node("src", [index]),
    node("readme", [parts]),
    remote,
  ]);
});

test("a move onto itself, into its own children, or of or to a node that is not there gives the data back", () => {
  expect(move("src", "after", "src")).toBe(data);
  expect(move("src", "inside", "button")).toBe(data);
  expect(move("nowhere", "before", "src")).toBe(data);
  expect(move("src", "before", "nowhere")).toBe(data);
});

test("a row has a line for each level above it that goes on, none for one that ended, and one that ends at the last node", () => {
  const tree = [
    node("top", [node("middle", [node("first"), node("last", [node("deep")])]), node("end")]),
    node("other", [node("only", [node("leaf")])]),
  ];
  const rows = flattenTreeData(tree, getTreeExpandedState(tree, "*"));
  expect(rows.map(({ node: { value }, level, linesPath }) => [value, level, linesPath])).toEqual([
    ["top", 1, []],
    ["middle", 2, ["continuing"]],
    ["first", 3, ["continuing", "continuing"]],
    ["last", 3, ["continuing", "closing"]],
    ["deep", 4, ["continuing", "none", "closing"]],
    ["end", 2, ["closing"]],
    ["other", 1, []],
    ["only", 2, ["closing"]],
    ["leaf", 3, ["none", "closing"]],
  ]);
});
