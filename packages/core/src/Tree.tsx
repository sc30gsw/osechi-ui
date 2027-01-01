import { createClickOutside } from "@osechi/primitives";
import * as stylex from "@stylexjs/stylex";
import { createEffect, createMemo, createUniqueId, onCleanup, untrack } from "solid-js";
import { bindTreeNodes } from "#/src/bind-tree-nodes.ts";
import { createTree } from "#/src/create-tree.ts";
import { createTreeDrag } from "#/src/create-tree-drag.ts";
import { createTreeMove } from "#/src/create-tree-move.ts";
import { createBehaviour, tree } from "#/src/headless.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { treeRowLook } from "#/src/tree-row-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { primaryColors } from "#/src/primary-colors.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { treeVariables } from "#/src/Tree.variables.ts";
import {
  flattenTreeData,
  isBranch,
  isExpandedIn,
  loadedChildrenOf,
  rowOf,
  textOf,
  type TreeAllowDrop,
  type TreeDragDropPayload,
  type TreeNodeData,
} from "#/src/tree-data.ts";
import type { TreeRow } from "#/src/tree-key-states.ts";
import { defaultTreeLabels, type TreeLabels } from "#/src/tree-labels.ts";
import { treeLines } from "#/src/tree-lines.stylex.ts";
import { TreeMoveTexts } from "#/src/tree-move-texts.tsx";
import { TreeNodes } from "#/src/tree-node.tsx";
import type { RenderTreeNode } from "#/src/tree-node-payload.ts";
import { shapeOf } from "#/src/tree-shape.ts";
import type { TreeStore } from "#/src/tree-store.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const nestedInLines = ':is([data-with-lines] *):not([data-level="1"], [data-dragging])';
const lastInLines = `${nestedInLines}:last-child`;
const mouse = "@media (hover: hover)";
const focused = ':is([role="treeitem"]:focus-visible > *)';
const everyFocus = ':is([role="treeitem"]:focus > *)';
const selected = ":is([data-selected])";
const plainHover = ':hover:not([data-selected], [data-drag-over="inside"])';
const dropInside = ':is([data-drag-over="inside"])';

const own = stylex.create({
  root: {
    margin: 0,
    padding: 0,
  },
  node: {
    listStyle: "none",
    margin: 0,
    outline: { default: null, ":focus": "none" },
    padding: 0,
    position: { default: null, ":is([data-with-lines] *)": "relative" },
    "::before": {
      borderBlockStartColor: tokens["--osechi-color-border"],
      borderBlockStartStyle: "solid",
      borderBlockStartWidth: "0.0625rem",
      content: { default: null, [nestedInLines]: '""' },
      insetBlockStart: treeLines.middle,
      insetInlineStart: treeLines.column,
      pointerEvents: "none",
      position: "absolute",
      width: treeLines.reach,
      zIndex: 1,
    },
    "::after": {
      borderInlineStartColor: tokens["--osechi-color-border"],
      borderInlineStartStyle: "solid",
      borderInlineStartWidth: "0.0625rem",
      content: { default: null, [nestedInLines]: '""' },
      height: { default: "100%", [lastInLines]: treeLines.middle },
      insetBlockStart: 0,
      insetInlineStart: treeLines.column,
      pointerEvents: "none",
      position: "absolute",
      zIndex: 1,
    },
  },
  subtree: {
    margin: 0,
    padding: 0,
  },
  label: {
    backgroundColor: {
      default: "transparent",
      [plainHover]: { default: null, [mouse]: tokens["--osechi-color-default"] },
      [selected]: primaryColors["1"],
      [dropInside]: primaryColors["1"],
    },
    opacity: { default: null, "[data-dragging]": 0.4 },
    outlineColor: {
      default: focusRing.color,
      [selected]: primaryColors["9"],
      [dropInside]: primaryColors["9"],
    },
    outlineOffset: focusRing.inside,
    outlineStyle: { default: "none", [focused]: "solid", [dropInside]: "solid" },
    outlineWidth: focusRing.width,
    "::before": {
      backgroundColor: focusRing.color,
      content: { default: null, '[data-drag-over="before"]': '""' },
      height: "0.125rem",
      insetBlockStart: "-0.0625rem",
      insetInlineEnd: 0,
      insetInlineStart: treeLines.start,
      pointerEvents: "none",
      position: "absolute",
      zIndex: 1,
    },
    "::after": {
      backgroundColor: focusRing.color,
      content: { default: null, '[data-drag-over="after"]': '""' },
      height: "0.125rem",
      insetBlockEnd: "-0.0625rem",
      insetInlineEnd: 0,
      insetInlineStart: treeLines.start,
      pointerEvents: "none",
      position: "absolute",
      zIndex: 1,
    },
  },
});

const styles = withSharedLook(treeRowLook, own);

const rings = stylex.create({
  always: { outlineStyle: { default: "none", [everyFocus]: "solid", [dropInside]: "solid" } },
  never: { outlineStyle: { default: "none", [dropInside]: "solid" } },
});

export type TreeProps = ElementProps<
  "ul",
  typeof styles,
  {
    data: TreeNodeData[];
    children?: never;
    /** The state, from `createTree`, to expand, select and check nodes from outside the tree. Read once, as the tree is made. */
    store?: TreeStore;
    /** How far each level is indented: a key of the theme's `spacing`, a number of pixels or any CSS length. */
    levelOffset?: VariableProp<typeof treeVariables, "tree-level-offset">;
    /** A press on a node that has children, or Enter, expands or collapses it. */
    expandOnClick?: boolean;
    /** Space expands or collapses a node that has children. */
    expandOnSpace?: boolean;
    /** Space checks or unchecks a node. */
    checkOnSpace?: boolean;
    /** A press on a node, or Enter, selects it. */
    selectOnClick?: boolean;
    /** With `multiple` on the store, a press with Shift, and Shift with ArrowUp or ArrowDown, select every node from the one last selected by itself. */
    allowRangeSelection?: boolean;
    /** A press outside the tree clears the selection. */
    clearSelectionOnOutsideClick?: boolean;
    /** Renders the row of each node in place of its label. */
    renderNode?: RenderTreeNode;
    /** Keeps the nodes of a collapsed node in the document, hidden. */
    keepMounted?: boolean;
    /** Called when a node is dropped. Giving it lets nodes be dragged, and moved by the keyboard: Control or Command with an arrow key picks a node up, the arrow keys move it, Enter drops it and Escape cancels. The data is yours to change, for example with `moveTreeNode`. */
    onDragDrop?: (payload: TreeDragDropPayload) => void;
    /** Whether a node may be dropped at a place. A place it refuses is not marked, except the one where a move by the keyboard began. */
    allowDrop?: TreeAllowDrop;
    /** Lets a drag start only from the element that `renderNode` gives `dragHandleProps`. */
    withDragHandle?: boolean;
    /** Draws lines from each node to the nodes in it. */
    withLines?: boolean;
    /** The texts of a move by the keyboard, for a screen reader, in English unless given. */
    labels?: Partial<TreeLabels>;
  }
>;

const defaults = defaultsOf<TreeProps>(treeVariables)({
  expandOnClick: true,
  expandOnSpace: true,
  allowRangeSelection: true,
});

type Item = { value: string; label: string; children?: Item[] };

function itemsOf(data: readonly TreeNodeData[]): Item[] {
  return data.map((node) => ({
    value: node.value,
    label: textOf(node),
    ...(isBranch(node) ? { children: itemsOf(loadedChildrenOf(node)) } : {}),
  }));
}

const rootVariables = rootVariablesOf(treeVariables, defaults, {
  variables: { "tree-level-offset": "levelOffset" },
});

export function Tree(rawProps: TreeProps) {
  const props = withDefaults(defaults, rawProps);
  const ownStore = createTree();
  const store = untrack(() => props.store) ?? ownStore;
  const instructionsId = createUniqueId();
  const elements = new Map<string, HTMLElement>();

  const rows = (): TreeRow[] =>
    untrack(() => flattenTreeData(props.data, store.getExpandedState()).map(rowOf));
  const allows = (payload: TreeDragDropPayload) =>
    untrack(() => props.allowDrop)?.(payload) !== false;
  const drops = (payload: TreeDragDropPayload) => untrack(() => props.onDragDrop)?.(payload);
  const isMovable = () => props.onDragDrop !== undefined;

  const drag = createTreeDrag({
    store,
    isMovable: () => untrack(isMovable),
    byHandle: () => untrack(() => props.withDragHandle) === true,
    allows,
    onDrop: drops,
  });
  const labels = () => ({
    ...defaultTreeLabels,
    ...Object.fromEntries(
      Object.entries(props.labels ?? {}).filter(([, label]) => label !== undefined),
    ),
  });
  const move = createTreeMove({
    rows,
    allows,
    onDrop: (payload) => {
      if (payload.position === "inside") store.expand(payload.targetNode);
      drops(payload);
    },
    labels: () => untrack(labels),
    elementOf: (value) => elements.get(value),
  });

  const items = createMemo(() => itemsOf(props.data));
  const expandedValues = createMemo(() => {
    const state = store.expandedState();
    return Object.keys(state).filter((value) => isExpandedIn(state, value));
  });
  const behaviour = createBehaviour(tree, () => ({
    items: items(),
    ...(store.multiple() || store.selectedState().length > 1
      ? { mode: "multiple" as const, value: store.selectedState() }
      : { mode: "single" as const, value: store.selectedState()[0] ?? null }),
    expanded: expandedValues(),
    keepMounted: props.keepMounted === true,
    announcement: () => null,
    onExpandedChange: (next: string[]) => {
      const before = store.getExpandedState();
      for (const value of next) if (!isExpandedIn(before, value)) store.expand(value);
      for (const value of Object.keys(before)) {
        if (isExpandedIn(before, value) && !next.includes(value)) store.collapse(value);
      }
    },
    onValueChange: (next: string | string[] | null) =>
      store.setSelectedState(
        [next]
          .flat()
          .filter((value) => value !== null)
          .slice(untrack(store.multiple) ? 0 : -1),
      ),
  }));

  const outside = createClickOutside(
    () => store.clearSelected(),
    undefined,
    undefined,
    () => props.clearSelectionOnOutsideClick === true,
  );
  let unregister: (() => void) | undefined;
  onCleanup(() => unregister?.());

  const { root, part } = behaviour.bind(
    createParts(treeVariables, styles, props, {
      ...rootVariables,
      ring: rings,
      keep: [
        "data",
        "store",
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
      mod: () => ({ "tree-root": true, "with-lines": props.withLines }),
    }),
    {
      root: {
        slot: "root",
        own: {
          ref: [
            outside,
            (element: HTMLElement) => {
              unregister = store.registerRoot(element);
            },
          ],
        },
      },
    },
  );
  const nodes = bindTreeNodes({
    behaviour,
    part,
    store,
    settings: () => props,
    isMovable,
    instructionsId,
    rows,
    elements,
    drag,
    move,
  });

  const focusedValue = () =>
    [...elements].find(([, item]) => item === item.ownerDocument.activeElement)?.[0];

  createEffect(
    () => ({ data: props.data, shape: shapeOf(props.data), focused: focusedValue() }),
    ({ data, focused }) => {
      store.initialize(data);
      const { activeElement, body } = document;
      if (focused === undefined || (activeElement !== null && activeElement !== body)) return;
      elements.get(focused)?.focus();
    },
  );
  createEffect(
    () => ({ data: props.data, state: store.expandedState() }),
    () => store.applyPendingScroll(),
  );

  return (
    <TreeMoveTexts
      shown={isMovable()}
      instructionsId={instructionsId}
      instructions={labels().dragDropInstructions}
      announcement={move.announcement()}
    >
      <ul {...root}>
        <TreeNodes nodes={props.data} level={1} tree={nodes} />
      </ul>
    </TreeMoveTexts>
  );
}

Tree.classes = {
  root: stableClass("Tree", "root"),
  node: stableClass("Tree", "node"),
  subtree: stableClass("Tree", "subtree"),
  label: stableClass("Tree", "label"),
};
Tree.varsResolver = varsResolverOf(treeVariables, defaults, rootVariables);
Tree.extend = extend<TreeProps>;
Tree.withProps = withProps(Tree);
