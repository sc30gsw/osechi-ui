import { createRoot } from "solid-js";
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
