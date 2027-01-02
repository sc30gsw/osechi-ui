import { createRoot, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createTree } from "#/src/create-tree.ts";
import type { TreeStoreOptions } from "#/src/tree-store.ts";

const data = [{ value: "src", label: "src", children: [{ value: "index", label: "index.ts" }] }];

const treeOf = (options: TreeStoreOptions) => createRoot(() => createTree(options));

test("data whose nodes the expanded state names already asks for no other state, and data with more nodes does", () => {
  const heard: unknown[] = [];
  const store = treeOf({
    initialExpandedState: { src: true, index: false },
    onExpandedStateChange: (state) => heard.push(state),
  });
  store.initialize(data);
  expect(heard).toEqual([]);
  store.initialize([...data, { value: "readme", label: "readme.md" }]);
  expect(heard).toEqual([{ src: true, index: false, readme: false }]);
});

test("with checkStrictly, checking a checked node tells nobody", () => {
  const heard: unknown[] = [];
  const store = treeOf({ checkStrictly: true, onCheckedStateChange: (all) => heard.push(all) });
  store.initialize(data);
  store.checkNode("src");
  store.checkNode("src");
  expect(heard).toEqual([["src"]]);
});

const project = [
  {
    value: "src",
    label: "src",
    children: [
      { value: "lib", label: "lib", children: [{ value: "a", label: "a.ts" }] },
      { value: "b", label: "b.ts" },
    ],
  },
];

test("the checked state holds leaves in place of the nodes above them once the data comes", () => {
  const checkedOnce = (initialCheckedState: string[]) => {
    const store = treeOf({ initialCheckedState });
    store.initialize(project);
    return store.getCheckedState();
  };
  expect(checkedOnce(["a", "src"])).toEqual(["a", "b"]);
  expect(checkedOnce(["a", "lib"])).toEqual(["a"]);
  expect(checkedOnce(["a", "b"])).toEqual(["a", "b"]);
});

test("a tree without data checks no node, opens one it does not know, and loads nothing without onLoadChildren", async () => {
  const store = treeOf({});
  store.checkAllNodes();
  expect(store.getCheckedState()).toEqual([]);
  store.expand("nowhere");
  expect(store.getExpandedState()).toEqual({ nowhere: true });
  await store.loadNode("nowhere");
  flush();
  expect(store.isNodeLoading("nowhere")).toBe(false);
  expect(store.getNodeLoadError("nowhere")).toBeNull();
});

test("expandParents opens only the nodes above that are closed, loads those whose children are out of date, and tells nobody when all are open", () => {
  const opened: string[] = [];
  const loaded: string[] = [];
  const states: unknown[] = [];
  const store = treeOf({
    initialExpandedState: { src: true, lib: false, a: false, b: false },
    onNodeExpand: (value) => opened.push(value),
    onLoadChildren: async (value) => void loaded.push(value),
    onExpandedStateChange: (state) => states.push(state),
  });
  store.initialize(project);
  store.invalidateNode("lib");
  store.expandParents("a");
  store.expandParents("a");
  expect(opened).toEqual(["lib"]);
  expect(loaded).toEqual(["lib"]);
  expect(states).toEqual([{ src: true, lib: true, a: false, b: false }]);
});

test("with checkStrictly, a node is checked and unchecked beside the others, by one or by a list", () => {
  const store = treeOf({ checkStrictly: true });
  store.initialize(project);
  store.setCheckedState(["src", "b"]);
  store.checkNode("a");
  expect(store.getCheckedState()).toEqual(["src", "b", "a"]);
  store.uncheckNode("src");
  expect(store.getCheckedState()).toEqual(["b", "a"]);
});

test("a node is checked as the newest data and state say, also when both change at once", () => {
  const store = treeOf({});
  store.initialize(project);
  store.checkNode("b");
  flush();
  expect([store.isNodeChecked("b"), store.isNodeIndeterminate("src")]).toEqual([true, true]);
  store.initialize([{ value: "c", label: "c.ts" }, ...project]);
  store.setCheckedState(["c", "a", "b"]);
  flush();
  expect([store.isNodeChecked("c"), store.isNodeChecked("src")]).toEqual([true, true]);
});
