import { expect, vi } from "vite-plus/test";
import { functionEntry } from "#/spec/fixtures.ts";
import type { FunctionEntry, Rendered } from "#/spec/format.ts";
import { treeData } from "#/spec/tree-data.ts";
import { libraryOf, settle } from "#/spec/tree-nodes.ts";
import type * as Library from "#/src/index.ts";

export const treeFunctions = [
  "createTree",
  "defaultTreeNodeFilter",
  "filterTreeData",
  "flattenTreeData",
  "getTreeExpandedState",
  "mergeAsyncChildren",
  "moveTreeNode",
] as const;

async function storeOf(
  rendered: Rendered,
  options: Library.TreeStoreOptions = {},
): Promise<Library.TreeStore> {
  const store = rendered.inside(() => libraryOf(rendered).createTree(options));
  store.initialize(treeData);
  await settle();
  return store;
}

const checksOf = (store: Library.TreeStore) =>
  store
    .getCheckedNodes()
    .map(({ value, checked }) => `${value} ${checked ? "checked" : "partly"}`)
    .toSorted();

const button = "src/components/Button.tsx";
const card = "src/components/Card.tsx";

type Entry = FunctionEntry<{
  readonly props: readonly [];
  readonly parts: readonly [];
  readonly variables: readonly [];
  readonly exports: typeof treeFunctions;
}>;

export const treeStoreEntries: readonly Entry[] = [
  functionEntry({
    id: "Tree.store.checks",
    says: "checkNode checks every node without children under the node, a node above is checked once all of them are and partly checked before that, and uncheckNode takes them back",
    about: "export createTree",
    assert: async (rendered) => {
      const onCheckedStateChange = vi.fn();
      const store = await storeOf(rendered, { onCheckedStateChange });
      store.checkNode("src/components");
      await settle();
      expect(store.checkedState(), "checked").toEqual([button, card]);
      expect(onCheckedStateChange, "onCheckedStateChange").toHaveBeenLastCalledWith([button, card]);
      expect(checksOf(store), "told of each node").toEqual(
        ["src partly", `${button} checked`, `${card} checked`, "src/components checked"].toSorted(),
      );
      expect(store.isNodeIndeterminate("src"), "src").toBe(true);
      store.checkNode("src/index.ts");
      await settle();
      expect(store.isNodeChecked("src"), "src with all of it").toBe(true);
      store.uncheckNode("src/components");
      await settle();
      expect(store.checkedState(), "after uncheckNode").toEqual(["src/index.ts"]);
    },
  }),
  functionEntry({
    id: "Tree.store.checks-strictly",
    says: "with checkStrictly a node is checked by itself, and no node is partly checked",
    about: "export createTree",
    assert: async (rendered) => {
      const store = await storeOf(rendered, { checkStrictly: true });
      store.checkNode("src");
      await settle();
      expect(store.checkedState(), "checked").toEqual(["src"]);
      expect(store.isNodeChecked("src/index.ts"), "a node in it").toBe(false);
      store.uncheckNode("src");
      store.checkNode("src/index.ts");
      await settle();
      expect(store.isNodeIndeterminate("src"), "the node above").toBe(false);
      store.checkAllNodes();
      await settle();
      expect(store.checkedState(), "checkAllNodes").toHaveLength(6);
    },
  }),
  functionEntry({
    id: "Tree.store.initial",
    says: "a store starts with the initial states, turns a checked node into the nodes without children in it, and lists every node of the data as closed unless it was open",
    about: "export createTree",
    assert: async (rendered) => {
      const store = await storeOf(rendered, {
        initialExpandedState: { src: true },
        initialSelectedState: ["package.json"],
        initialCheckedState: ["src/components"],
      });
      expect(store.expandedState(), "expanded").toMatchObject({
        src: true,
        "src/components": false,
        "package.json": false,
      });
      expect(store.selectedState(), "selected").toEqual(["package.json"]);
      expect(store.checkedState(), "checked").toEqual([button, card]);
    },
  }),
  functionEntry({
    id: "Tree.store.controlled",
    says: "a state that the app holds changes only when the app changes it, and its callback hears what was asked",
    about: "export createTree",
    assert: async (rendered) => {
      const onExpandedStateChange = vi.fn();
      const onSelectedStateChange = vi.fn();
      const store = await storeOf(rendered, {
        expandedState: { src: false },
        selectedState: ["package.json"],
        onExpandedStateChange,
        onSelectedStateChange,
      });
      store.expand("src");
      store.select("src");
      await settle();
      expect(store.expandedState().src, "expanded").toBe(false);
      expect(store.selectedState(), "selected").toEqual(["package.json"]);
      expect(onExpandedStateChange, "onExpandedStateChange").toHaveBeenLastCalledWith(
        expect.objectContaining({ src: true }),
      );
      expect(onSelectedStateChange, "onSelectedStateChange").toHaveBeenLastCalledWith(["src"]);
    },
  }),
  functionEntry({
    id: "Tree.store.now",
    says: "the getters give each state as it is at the call, before the page has updated",
    about: "export createTree",
    assert: async (rendered) => {
      const store = await storeOf(rendered, { multiple: true });
      store.expand("src");
      store.select("src");
      store.select("package.json");
      store.checkNode("package.json");
      expect(store.getExpandedState().src, "expanded").toBe(true);
      expect(store.getSelectedState(), "selected").toEqual(["src", "package.json"]);
      expect(store.getAnchorNode(), "the anchor").toBe("package.json");
      expect(store.getCheckedState(), "checked").toEqual(["package.json"]);
      await settle();
    },
  }),
  functionEntry({
    id: "Tree.store.every-node",
    says: "expandAllNodes and collapseAllNodes set every node of the data, and setExpandedState sets the ones it is given",
    about: "export createTree",
    assert: async (rendered) => {
      const store = await storeOf(rendered);
      const values = () => new Set(Object.values(store.expandedState()));
      store.expandAllNodes();
      await settle();
      expect([...values()], "expandAllNodes").toEqual([true]);
      store.collapseAllNodes();
      await settle();
      expect([...values()], "collapseAllNodes").toEqual([false]);
      store.setExpandedState({ src: true });
      await settle();
      expect(store.expandedState(), "setExpandedState").toEqual({ src: true });
    },
  }),
  functionEntry({
    id: "Tree.store.from-previous",
    says: "each setter also takes a function of the state as it is at the call, so two calls in a row both count, whoever holds the state",
    about: "export createTree",
    assert: async (rendered) => {
      const held = { expandedState: {}, selectedState: [], checkedState: [] };
      for (const state of [{}, held]) {
        const onExpandedStateChange = vi.fn();
        const onSelectedStateChange = vi.fn();
        const onCheckedStateChange = vi.fn();
        const store = await storeOf(rendered, {
          ...state,
          multiple: true,
          onExpandedStateChange,
          onSelectedStateChange,
          onCheckedStateChange,
        });
        store.setExpandedState((previous) => ({ ...previous, src: true }));
        store.setExpandedState((previous) => ({ ...previous, "src/components": true }));
        store.setSelectedState((previous) => [...previous, "src"]);
        store.setSelectedState((previous) => [...previous, "package.json"]);
        store.setCheckedState((previous) => [...previous, "src/components"]);
        store.setCheckedState((previous) => [...previous, "package.json"]);
        await settle();
        expect(onExpandedStateChange, "expanded").toHaveBeenLastCalledWith(
          expect.objectContaining({ src: true, "src/components": true }),
        );
        expect(onSelectedStateChange, "selected").toHaveBeenLastCalledWith(["src", "package.json"]);
        expect(onCheckedStateChange, "checked").toHaveBeenLastCalledWith([
          button,
          card,
          "package.json",
        ]);
      }
    },
  }),
  functionEntry({
    id: "Tree.store.path",
    says: "getNodePath gives the values down to a node or null, and expandParents opens the nodes above it, tells onNodeExpand of each and leaves the node closed",
    about: "export createTree",
    assert: async (rendered) => {
      const onNodeExpand = vi.fn();
      const store = await storeOf(rendered, { onNodeExpand });
      expect(store.getNodePath(button), "the path").toEqual(["src", "src/components", button]);
      expect(store.getNodePath("missing"), "of no node").toBeNull();
      store.expandParents("src/components");
      await settle();
      expect(store.expandedState(), "expanded").toMatchObject({
        src: true,
        "src/components": false,
      });
      expect(onNodeExpand.mock.calls, "onNodeExpand").toEqual([["src"]]);
    },
  }),
  functionEntry({
    id: "Tree.data.expanded-state",
    says: 'getTreeExpandedState opens the nodes it is given, or every node for "*"',
    about: "export getTreeExpandedState",
    assert: (rendered) => {
      const { getTreeExpandedState } = libraryOf(rendered);
      const some = getTreeExpandedState(treeData, ["src"]);
      expect(some, "some").toMatchObject({ src: true, "src/components": false });
      expect(Object.keys(some), "every node").toHaveLength(6);
      expect(new Set(Object.values(getTreeExpandedState(treeData, "*"))), "*").toEqual(
        new Set([true]),
      );
    },
  }),
  functionEntry({
    id: "Tree.data.flat",
    says: "flattenTreeData gives the rows that show, with their depth, parent and lines",
    about: "export flattenTreeData",
    assert: (rendered) => {
      const { flattenTreeData } = libraryOf(rendered);
      const rows = flattenTreeData(treeData, { src: true, "src/components": true });
      expect(
        rows.map(({ node, level, parent, linesPath }) => [node.value, level, parent, linesPath]),
      ).toEqual([
        ["src", 1, null, []],
        ["src/components", 2, "src", ["continuing"]],
        [button, 3, "src/components", ["continuing", "continuing"]],
        [card, 3, "src/components", ["continuing", "closing"]],
        ["src/index.ts", 2, "src", ["closing"]],
        ["package.json", 1, null, []],
      ]);
      expect(
        rows.map(({ hasChildren }) => hasChildren),
        "hasChildren",
      ).toEqual([true, true, false, false, false, false]);
    },
  }),
  functionEntry({
    id: "Tree.data.filter",
    says: "filterTreeData keeps the nodes that match and the nodes above them, whatever the case and the spaces around the query, and gives the data back for an empty query",
    about: "export filterTreeData",
    assert: (rendered) => {
      const { filterTreeData, flattenTreeData, getTreeExpandedState } = libraryOf(rendered);
      const valuesOf = (data: Library.TreeNodeData[]) =>
        flattenTreeData(data, getTreeExpandedState(data, "*")).map(({ node }) => node.value);
      expect(valuesOf(filterTreeData(treeData, " BUTTON ")), "a query").toEqual([
        "src",
        "src/components",
        button,
      ]);
      expect(filterTreeData(treeData, " "), "an empty one").toBe(treeData);
      expect(
        valuesOf(filterTreeData(treeData, "x", (_, node) => node.value === "package.json")),
        "a filter of the app",
      ).toEqual(["package.json"]);
    },
  }),
  functionEntry({
    id: "Tree.data.default-filter",
    says: "defaultTreeNodeFilter reads the label, or the value when the label is no string",
    about: "export defaultTreeNodeFilter",
    assert: (rendered) => {
      const { defaultTreeNodeFilter } = libraryOf(rendered);
      expect(defaultTreeNodeFilter("READ", { value: "a", label: "readme" }), "label").toBe(true);
      expect(defaultTreeNodeFilter("a", { value: "a", label: "readme" }), "its value").toBe(true);
      expect(defaultTreeNodeFilter("x", { value: "x", label: "readme" }), "value").toBe(false);
      expect(defaultTreeNodeFilter("x", { value: "x", label: 1 }), "no string").toBe(true);
    },
  }),
  functionEntry({
    id: "Tree.data.merge",
    says: "mergeAsyncChildren gives a node its children, takes its hasChildren away and keeps every node beside its path",
    about: "export mergeAsyncChildren",
    assert: (rendered) => {
      const { mergeAsyncChildren } = libraryOf(rendered);
      const data = [{ value: "a", label: "a", hasChildren: true }, ...treeData];
      const children = [{ value: "a/b", label: "b" }];
      const merged = mergeAsyncChildren(data, "a", children);
      expect(merged[0], "the node").toEqual({ value: "a", label: "a", children });
      expect(merged[1], "another").toBe(treeData[0]);
      expect(mergeAsyncChildren(data, "missing", children), "no node").toBe(data);
    },
  }),
  functionEntry({
    id: "Tree.data.move",
    says: "moveTreeNode puts a node before, after or inside another, and gives the data back for a move into itself",
    about: "export moveTreeNode",
    assert: (rendered) => {
      const { flattenTreeData, getTreeExpandedState, moveTreeNode } = libraryOf(rendered);
      const moved = (
        draggedNode: string,
        position: Library.TreeDragDropPosition,
        targetNode: string,
      ) => {
        const data = moveTreeNode(treeData, { draggedNode, targetNode, position });
        return flattenTreeData(data, getTreeExpandedState(data, "*")).map(
          ({ node, level }) => `${level} ${node.value.split("/").at(-1)}`,
        );
      };
      expect(moved("package.json", "before", "src")[0], "before").toBe("1 package.json");
      expect(moved("src/index.ts", "after", "src"), "after").toEqual([
        "1 src",
        "2 components",
        "3 Button.tsx",
        "3 Card.tsx",
        "1 index.ts",
        "1 package.json",
      ]);
      expect(moved("package.json", "inside", "src/components")[4], "inside").toBe("3 package.json");
      const itself = { draggedNode: "src", targetNode: button, position: "inside" } as const;
      expect(moveTreeNode(treeData, itself), "into itself").toBe(treeData);
    },
  }),
];
