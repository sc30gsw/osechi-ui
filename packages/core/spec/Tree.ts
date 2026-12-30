import { expect, vi } from "vite-plus/test";
import { computed, fixture, pixelsInRem, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, PropsOf, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";
import { treeData } from "#/spec/tree-data.ts";
import {
  labelIn,
  libraryOf,
  nodeIn,
  press,
  pressKey,
  settle,
  valuesIn,
} from "#/spec/tree-nodes.ts";
import { treeFunctions, treeStoreEntries } from "#/spec/tree-store.ts";

const reference = {
  props: [
    "data",
    "store",
    "levelOffset",
    "expandOnClick",
    "expandOnSpace",
    "checkOnSpace",
    "selectOnClick",
    "allowRangeSelection",
    "clearSelectionOnOutsideClick",
    "renderNode",
    "keepMounted",
    "onDragDrop",
    "allowDrop",
    "withDragHandle",
    "withLines",
    "labels",
  ],
  parts: ["root", "node", "subtree", "label"],
  variables: ["--tree-level-offset"],
  exports: ["FlatTreeNode", ...treeFunctions],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const { renderRoot: _renderRoot, ...sharedStatuses } = layoutStatuses;
const statuses = {
  ...sharedStatuses,
  "mod over the component's data attributes": undefined,
  "static classes": "holds",
} as const;

const base = { data: treeData, "aria-label": "Files" };
const tree = (props: Partial<PropsOf<"Tree">> = {}) => fixture("Tree", { ...base, ...props });
const unbuiltTree = (props: Props) => unbuilt("Tree", { ...base, keepMounted: true, ...props });

const shownTree = () => {
  const found = document.querySelector<HTMLElement>('[role="tree"]');
  if (found === null) throw new Error("The page shows no tree.");
  return found;
};

const entries: readonly Entry[] = [
  {
    id: "Tree.structure.roles",
    says: "the root is a tree, each node a treeitem named by its row, and the nodes in a node are in a group",
    about: "prop data",
    fixture: tree({ keepMounted: true }),
    assert: async ({ root, axe }) => {
      expect(root.getAttribute("role"), "the root").toBe("tree");
      expect(root.hasAttribute("data-tree-root"), "data-tree-root").toBe(true);
      expect(valuesIn(root), "nodes").toHaveLength(6);
      const src = nodeIn(root, "src");
      expect(src.getAttribute("aria-labelledby"), "its name").toBe(labelIn(root, "src").id);
      expect(src.querySelector(':scope > [role="group"]'), "a group").not.toBeNull();
      expect(await axe(), "axe").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Tree.structure.names",
    says: "a node is named by its own row, without the text of the nodes in it",
    about: "part node",
    fixture: tree(),
    assert: async ({ root }) => {
      await press(labelIn(root, "src"));
      const named = nodeIn(root, "src").getAttribute("aria-labelledby") ?? "";
      expect(document.getElementById(named)).toBe(labelIn(root, "src"));
      expect(labelIn(root, "src").textContent).toBe("src");
    },
    status: "holds",
  },
  {
    id: "Tree.structure.levels",
    says: "a node tells its level, its place among the nodes beside it and data-level, and its row is indented by levelOffset for each level",
    about: "prop levelOffset",
    fixture: tree({ keepMounted: true, levelOffset: 10 }),
    assert: async ({ root, update }) => {
      const index = nodeIn(root, "src/index.ts");
      const told = ["aria-level", "aria-posinset", "aria-setsize", "data-level"];
      expect(told.map((name) => index.getAttribute(name))).toEqual(["2", "2", "2", "2"]);
      await press(labelIn(root, "src"));
      const indent = (value: string) =>
        Number.parseFloat(computed(labelIn(root, value), "padding-inline-start"));
      expect(indent("src/index.ts") - indent("src"), "a number of pixels").toBe(10);
      update({ levelOffset: "xl" });
      expect(indent("src/index.ts") - indent("src"), "a key of the theme").toBe(32);
    },
    status: "holds",
  },
  {
    id: "Tree.structure.level-variable",
    says: "--tree-level-offset on the root holds the indent of one level",
    about: "variable --tree-level-offset",
    fixture: tree({ levelOffset: 10 }),
    assert: ({ root }) => {
      expect(computed(root, "--tree-level-offset")).toBe(pixelsInRem(10));
    },
    status: "holds",
  },
  {
    id: "Tree.press.expand",
    says: "a press on a node with children expands it, and expandOnClick={false} leaves it",
    about: "prop expandOnClick",
    fixture: tree(),
    assert: async ({ root, update }) => {
      await press(labelIn(root, "src"));
      expect(nodeIn(root, "src").getAttribute("aria-expanded"), "a press").toBe("true");
      update({ expandOnClick: false });
      await press(labelIn(root, "src"));
      expect(nodeIn(root, "src").getAttribute("aria-expanded"), "without").toBe("true");
    },
    status: "holds",
  },
  {
    id: "Tree.press.select",
    says: "a press selects a node only with selectOnClick",
    about: "prop selectOnClick",
    fixture: tree(),
    assert: async ({ root, update }) => {
      const item = nodeIn(root, "package.json");
      await press(labelIn(root, "package.json"));
      expect(item.getAttribute("aria-selected"), "without").toBe("false");
      update({ selectOnClick: true });
      await press(labelIn(root, "package.json"));
      expect(item.getAttribute("aria-selected"), "with").toBe("true");
      expect(labelIn(root, "package.json").hasAttribute("data-selected"), "its row").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Tree.space.expand",
    says: "Space expands a node, and with expandOnSpace={false} does nothing",
    about: "prop expandOnSpace",
    fixture: tree(),
    assert: async ({ root, update }) => {
      const src = nodeIn(root, "src");
      src.focus();
      expect(await pressKey(src, " "), "taken").toBe(true);
      expect(src.getAttribute("aria-expanded"), "Space").toBe("true");
      update({ expandOnSpace: false });
      await pressKey(src, " ");
      expect(src.getAttribute("aria-expanded"), "without").toBe("true");
    },
    status: "holds",
  },
  {
    id: "Tree.space.check",
    says: "with checkOnSpace each node tells aria-checked, and Space checks and unchecks it",
    about: "prop checkOnSpace",
    fixture: tree({ keepMounted: true }),
    assert: async ({ root, update }) => {
      const item = nodeIn(root, "package.json");
      expect(item.hasAttribute("aria-checked"), "without").toBe(false);
      update({ checkOnSpace: true });
      expect(item.getAttribute("aria-checked"), "before").toBe("false");
      item.focus();
      await pressKey(item, " ");
      expect(item.getAttribute("aria-checked"), "Space").toBe("true");
      await pressKey(item, " ");
      expect(item.getAttribute("aria-checked"), "again").toBe("false");
    },
    status: "holds",
  },
  {
    id: "Tree.select.range",
    says: "allowRangeSelection={false} makes a press with Shift select as a press alone does",
    about: "prop allowRangeSelection",
    fixture: tree({ selectOnClick: true, allowRangeSelection: false }),
    assert: async ({ root }) => {
      await press(labelIn(root, "src"));
      labelIn(root, "package.json").dispatchEvent(
        new MouseEvent("click", { bubbles: true, shiftKey: true }),
      );
      await settle();
      expect(nodeIn(root, "package.json").getAttribute("aria-selected"), "the last").toBe("true");
      expect(nodeIn(root, "src/index.ts").getAttribute("aria-selected"), "between").toBe("false");
    },
    status: "holds",
  },
  {
    id: "Tree.select.outside",
    says: "a press outside the tree clears the selection only with clearSelectionOnOutsideClick",
    about: "prop clearSelectionOnOutsideClick",
    fixture: tree({ selectOnClick: true }),
    assert: async ({ root, update }) => {
      const item = nodeIn(root, "package.json");
      const outside = async () => {
        for (const type of ["pointerdown", "pointerup"]) {
          document.body.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1 }));
        }
        await settle();
      };
      await press(labelIn(root, "package.json"));
      await outside();
      expect(item.getAttribute("aria-selected"), "without").toBe("true");
      update({ clearSelectionOnOutsideClick: true });
      await outside();
      expect(item.getAttribute("aria-selected"), "with").toBe("false");
    },
    status: "holds",
  },
  {
    id: "Tree.children.mounted",
    says: "the nodes of a collapsed node are in the document only with keepMounted, and are hidden",
    about: "prop keepMounted",
    fixture: tree(),
    assert: ({ root, update }) => {
      expect(valuesIn(root), "without").toEqual(["src", "package.json"]);
      update({ keepMounted: true });
      expect(valuesIn(root), "with").toHaveLength(6);
      expect(nodeIn(root, "src/index.ts").checkVisibility(), "shown").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Tree.node.render",
    says: "renderNode renders the row of each node from its data and state in place of the label",
    about: "prop renderNode",
    fixture: tree({
      renderNode: (row) =>
        (() =>
          `${row.node.value} ${row.level} ${row.hasChildren} ${row.isRoot} ${row.expanded}`) as never,
    }),
    assert: async ({ root }) => {
      const src = nodeIn(root, "src");
      expect(src.textContent, "what it is given").toBe("src 1 true true false");
      src.focus();
      await pressKey(src, "ArrowRight");
      expect(src.textContent, "expanded").toContain("src 1 true true true");
      expect(nodeIn(root, "src/index.ts").textContent, "a node in it").toBe(
        "src/index.ts 2 false false false",
      );
    },
    status: "holds",
  },
  {
    id: "Tree.store.given",
    says: "the tree shows the state of the store it is given, and hears a change made through it",
    about: "prop store",
    fixture: fixture("Box", {}, "Content"),
    assert: async (rendered) => {
      const { createTree } = libraryOf(rendered);
      const store = rendered.inside(() => createTree({ initialExpandedState: { src: true } }));
      const beside = rendered.beside(tree({ store }));
      const root = shownTree();
      expect(valuesIn(root), "its initial state").toHaveLength(4);
      store.collapse("src");
      await settle();
      expect(valuesIn(root), "after collapse").toHaveLength(2);
      beside.unmount();
    },
    status: "holds",
  },
  {
    id: "Tree.drag.draggable",
    says: "rows are draggable while onDragDrop is given, and tell how to move a node by the keyboard",
    about: "prop onDragDrop",
    fixture: tree(),
    assert: ({ root, update }) => {
      expect(labelIn(root, "src").hasAttribute("draggable"), "without").toBe(false);
      update({ onDragDrop: vi.fn() });
      expect(labelIn(root, "src").getAttribute("draggable"), "with").toBe("true");
      const described = nodeIn(root, "src").getAttribute("aria-describedby") ?? "";
      expect(document.getElementById(described)?.textContent, "how").toContain(
        "press an arrow key",
      );
    },
    status: "holds",
  },
  {
    id: "Tree.drag.handle",
    says: "with withDragHandle a row is draggable only once its handle is held",
    about: "prop withDragHandle",
    fixture: tree({ onDragDrop: vi.fn(), withDragHandle: true }),
    assert: ({ root, update }) => {
      expect(labelIn(root, "src").getAttribute("draggable"), "with").toBe("false");
      update({ withDragHandle: false });
      expect(labelIn(root, "src").getAttribute("draggable"), "without").toBe("true");
    },
    status: "holds",
  },
  {
    id: "Tree.drag.refused",
    says: "a place that allowDrop refuses is not marked and takes no drop",
    about: "prop allowDrop",
    fixture: tree({ onDragDrop: vi.fn(), allowDrop: () => false }),
    assert: async ({ root, update }) => {
      const drag = async (type: string, value: string) => {
        const event = new DragEvent(type, { bubbles: true, cancelable: true });
        labelIn(root, value).dispatchEvent(event);
        await settle();
        return event.defaultPrevented;
      };
      await drag("dragstart", "package.json");
      expect(await drag("dragover", "src"), "refused").toBe(false);
      update({ allowDrop: () => true });
      expect(await drag("dragover", "src"), "allowed").toBe(true);
      expect(labelIn(root, "src").hasAttribute("data-drag-over"), "marked").toBe(true);
      await drag("dragend", "package.json");
    },
    status: "holds",
  },
  {
    id: "Tree.drag.labels",
    says: "labels replaces the texts of a move by the keyboard, one by one",
    about: "prop labels",
    fixture: tree({
      onDragDrop: vi.fn(),
      labels: { dragDropCancel: (node) => `Stopped ${node}` },
    }),
    assert: async ({ root, container }) => {
      const item = nodeIn(root, "package.json");
      const said = () => container.querySelector('[aria-live="assertive"]')?.textContent;
      item.focus();
      item.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowUp", ctrlKey: true, bubbles: true }),
      );
      await settle();
      expect(said(), "its own").toContain("Picked up package.json");
      await pressKey(item, "Escape");
      expect(said(), "given").toBe("Stopped package.json");
    },
    status: "holds",
  },
  {
    id: "Tree.lines.drawn",
    says: "withLines marks the root and draws a line from each node to the nodes in it",
    about: "prop withLines",
    fixture: tree({ keepMounted: true }),
    assert: async ({ root, update }) => {
      const line = () =>
        getComputedStyle(nodeIn(root, "src/index.ts"), "::before").getPropertyValue("content");
      await press(labelIn(root, "src"));
      expect(line(), "without").toBe("none");
      update({ withLines: true });
      expect(root.hasAttribute("data-with-lines"), "data-with-lines").toBe(true);
      expect(line(), "with").not.toBe("none");
      expect(
        getComputedStyle(nodeIn(root, "src"), "::before").getPropertyValue("content"),
        "at the top",
      ).toBe("none");
    },
    status: "holds",
  },
  {
    id: "Tree.flat.row",
    says: "FlatTreeNode is a treeitem that tells its level, its state and, from flatData, its place among the nodes beside it",
    about: "export FlatTreeNode",
    fixture: fixture("Box", {}, "Content"),
    assert: async (rendered) => {
      const { createTree, flattenTreeData } = libraryOf(rendered);
      const store = rendered.inside(() => createTree());
      const flatData = flattenTreeData(treeData, { src: true });
      const row = flatData.find(({ node }) => node.value === "src/index.ts");
      if (row === undefined) throw new Error("The data has no src/index.ts.");
      const beside = rendered.beside(
        fixture("Box", { role: "tree", "aria-label": "Files", mod: ["tree-root", "with-lines"] }, [
          fixture("FlatTreeNode", { ...row, store, flatData }),
        ]),
      );
      const item = nodeIn(shownTree(), "src/index.ts");
      const told = ["aria-level", "aria-posinset", "aria-setsize", "aria-selected"];
      expect(told.map((name) => item.getAttribute(name))).toEqual(["2", "2", "2", "false"]);
      const line = item.querySelector('[data-line="closing"]');
      expect(line, "its line").not.toBeNull();
      expect(line?.checkVisibility(), "shown with data-with-lines").toBe(true);
      beside.unmount();
    },
    status: "holds",
  },
];

export const treeSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({ component: "Tree", reference, fixture: unbuiltTree, statuses }),
    ...rootPromises<typeof reference>("Tree", unbuiltTree),
    ...entries,
    ...treeStoreEntries,
  ],
};
