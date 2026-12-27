import { createClickOutside } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { createEffect, createMemo, createUniqueId, onCleanup, Show, untrack } from "solid-js";
import { createTree } from "#/src/create-tree.ts";
import { createTreeDrag } from "#/src/create-tree-drag.ts";
import { createTreeMove } from "#/src/create-tree-move.ts";
import { createBehaviour, tree } from "#/src/headless.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { createKept } from "#/src/kept-value.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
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
  type TreeDragDropPayload,
  type TreeNodeData,
} from "#/src/tree-data.ts";
import { pressTreeItem, pressTreeKey, type TreeItemEvent } from "#/src/tree-item.ts";
import type { TreeRow } from "#/src/tree-key-states.ts";
import { defaultTreeLabels, type TreeLabels } from "#/src/tree-labels.ts";
import { treeLines } from "#/src/tree-lines.stylex.ts";
import { type TreeNodeState, TreeNodes, type TreeParts } from "#/src/tree-node.tsx";
import type { RenderTreeNode } from "#/src/tree-node-payload.ts";
import { shapeOf } from "#/src/tree-shape.ts";
import type { TreeStore } from "#/src/tree-store.ts";
import { VisuallyHidden } from "#/src/VisuallyHidden.tsx";

const nestedInLines = ':is([data-with-lines] *):not([data-level="1"], [data-dragging])';
const lastInLines = `${nestedInLines}:last-child`;
const mouse = "@media (hover: hover)";
const focused = ':is([role="treeitem"]:focus-visible > *)';
const selected = ":is([data-selected])";
const plainHover = ':hover:not([data-selected], [data-drag-over="inside"])';
const dropInside = ':is([data-drag-over="inside"])';

const styles = stylex.create({
  root: {
    margin: 0,
    padding: 0,
  },
  node: {
    listStyle: "none",
    margin: 0,
    outline: "none",
    padding: 0,
    position: { default: null, ":is([data-with-lines] *)": "relative" },
    "::before": {
      borderBlockStartColor: tokens["--osechi-color-border"],
      borderBlockStartStyle: "solid",
      borderBlockStartWidth: "1px",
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
      borderInlineStartWidth: "1px",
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
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      [plainHover]: { default: null, [mouse]: tokens["--osechi-color-default"] },
      [selected]: primaryColors["1"],
      [dropInside]: primaryColors["1"],
    },
    borderRadius: tokens["--osechi-radius-2xl"],
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    cursor: tokens["--osechi-cursor-type"],
    display: "flex",
    fontSize: tokens["--osechi-font-size-sm"],
    gap: "0.75rem",
    lineHeight: 1.43,
    minHeight: treeLines.row,
    opacity: { default: null, "[data-dragging]": 0.4 },
    outlineColor: {
      default: focusRing.color,
      [selected]: primaryColors["9"],
      [dropInside]: primaryColors["9"],
    },
    outlineOffset: focusRing.inside,
    outlineStyle: { default: "none", [focused]: "solid", [dropInside]: "solid" },
    outlineWidth: focusRing.width,
    overflowWrap: "anywhere",
    paddingBlock: "0.375rem",
    paddingInlineEnd: treeLines.edge,
    paddingInlineStart: treeLines.start,
    position: "relative",
    userSelect: "none",
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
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

/** @public */
export type TreeAllowDrop = (payload: TreeDragDropPayload) => boolean;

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
    /** With `multiple` on the store, a press with Shift, and Shift with ArrowUp or ArrowDown, select every node from the one selected last. */
    allowRangeSelection?: boolean;
    /** A press outside the tree clears the selection. */
    clearSelectionOnOutsideClick?: boolean;
    /** Renders the row of each node in place of its label. */
    renderNode?: RenderTreeNode;
    /** Keeps the nodes of a collapsed node in the document, hidden. */
    keepMounted?: boolean;
    /** Called when a node is dropped. Giving it lets nodes be dragged, and moved by the keyboard: Control or Command with an arrow key picks a node up, the arrow keys move it, Enter drops it and Escape cancels. The data is yours to change, for example with `moveTreeNode`. */
    onDragDrop?: (payload: TreeDragDropPayload) => void;
    /** Whether a node may be dropped at a place. A place it refuses is not marked. */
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
    label: typeof node.label === "string" ? node.label : node.value,
    ...(isBranch(node) ? { children: itemsOf(loadedChildrenOf(node)) } : {}),
  }));
}

const isTypedText = ({ key, ctrlKey, metaKey, altKey }: KeyboardEvent) =>
  key.length === 1 && key !== " " && !ctrlKey && !metaKey && !altKey;

export function Tree(rawProps: TreeProps) {
  const props = withDefaults(defaults, rawProps);
  const ownStore = createTree();
  const store = untrack(() => props.store) ?? ownStore;
  const instructionsId = createUniqueId();
  const elements = new Map<string, HTMLElement>();
  const refocus = createKept<string | null>(null);

  const rows = (): TreeRow[] =>
    untrack(() =>
      flattenTreeData(props.data, store.getExpandedState()).map(({ node, ...row }) => ({
        value: node.value,
        level: row.level,
        hasChildren: row.hasChildren,
        expanded: row.expanded,
      })),
    );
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
  const labels = () => ({ ...defaultTreeLabels, ...props.labels });
  const move = createTreeMove({
    rows,
    allows,
    onDrop: (payload) => {
      refocus.keep(payload.draggedNode);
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
    ...(store.multiple()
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
      store.setSelectedState([next].flat().filter((value) => value !== null)),
  }));

  const outside = createClickOutside(
    () => store.clearSelected(),
    undefined,
    undefined,
    () => props.clearSelectionOnOutsideClick === true,
  );
  let unregister: (() => void) | undefined;
  onCleanup(() => unregister?.());

  const parts = createParts(treeVariables, styles, props, {
    variables: { "tree-level-offset": "levelOffset" },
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
  });
  const { root, part } = behaviour.bind(parts, {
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
    node: ({ item }: TreeNodeState, element: (item: HTMLElement) => void) => ({
      slot: "item",
      props: () => ({ value: item().value }),
      ours: ["aria-busy", "aria-checked", "aria-describedby"],
      unheard: ["onClick"],
      hears: (event) =>
        !(event instanceof KeyboardEvent) ||
        (event.target === event.currentTarget && isTypedText(event)),
      own: {
        ref: element,
        onKeyDown: (event: TreeItemEvent<KeyboardEvent>) => {
          const pressed = untrack(item);
          if (untrack(isMovable) && move.press(event, pressed.value)) return;
          pressTreeKey(event, pressed, {
            rows,
            focus: (value) => elements.get(value)?.focus(),
          });
        },
        onFocusOut: ({ currentTarget, relatedTarget }: TreeItemEvent<FocusEvent>) => {
          if (relatedTarget instanceof Node && currentTarget.contains(relatedTarget)) return;
          move.cancelOn(untrack(item).value);
        },
      },
    }),
    label: ({ item, expanded }: TreeNodeState) => ({
      slot: "label",
      props: () => ({ value: item().value }),
      own: {
        onClick: (event: MouseEvent) => {
          const pressed = untrack(item);
          pressTreeItem(event, pressed, rows);
          elements.get(pressed.value)?.focus();
        },
        ...drag.handlersFor(() =>
          untrack(() => ({
            value: item().value,
            hasChildren: item().hasChildren,
            expanded: expanded(),
          })),
        ),
      },
    }),
    subtree: (value: () => string) => ({
      slot: "group",
      props: () => ({ value: value() }),
    }),
  });

  const dragOver = (value: string) => {
    const { over } = drag.shown();
    if (over?.value === value) return over.position;
    const mark = move.shown()?.mark;
    return mark?.targetNode === value ? mark.position : undefined;
  };
  const isMoved = (value: string) => move.shown()?.value === value;
  const parted: TreeParts = {
    store,
    settings: () => props,
    renderNode: () => props.renderNode,
    itemProps: (given, state, element) =>
      part(
        "node",
        () => {
          const { value } = state.item();
          return {
            ...given(),
            "aria-describedby": isMovable() ? instructionsId : undefined,
            "data-value": value,
            "data-dragging": isMoved(value) || drag.shown().dragged === value ? "" : undefined,
          };
        },
        state,
        element,
      ),
    rowProps: (state) =>
      part(
        "label",
        () => {
          const { value } = state.item();
          return {
            "data-value": value,
            ...(isMovable()
              ? {
                  role: "none",
                  draggable:
                    props.withDragHandle !== true || drag.shown().handle === value
                      ? "true"
                      : "false",
                  "data-dragging": isMoved(value) || drag.lifted() === value ? "" : undefined,
                  "data-drag-over": dragOver(value),
                }
              : {}),
          };
        },
        state,
      ),
    groupProps: (value) => part("subtree", () => ({}), value),
    showsGroup: (value) => behaviour.present("group", () => ({ value })),
    loaderProps: (level) => ({
      group: parts.part("subtree"),
      item: parts.part("node", () => ({ style: { "--tree-level": level } })),
      row: parts.part("label"),
    }),
    handleFor: (value) =>
      isMovable() && props.withDragHandle === true
        ? {
            onMouseDown: () => drag.grab(untrack(value)),
            tabindex: -1,
            "aria-hidden": "true",
          }
        : undefined,
    placed: (value, element) => {
      elements.set(value, element);
      return () => {
        if (elements.get(value) === element) elements.delete(value);
      };
    },
  };

  createEffect(
    () => ({ data: props.data, shape: shapeOf(props.data) }),
    ({ data }) => store.initialize(data),
  );
  createEffect(
    () => ({ data: props.data, state: store.expandedState() }),
    () => store.applyPendingScroll(),
  );
  createEffect(
    () => ({ data: props.data, value: refocus.shown() }),
    ({ value }) => {
      if (value === null) return;
      refocus.keep(null);
      elements.get(value)?.focus();
    },
  );

  return (
    <>
      <ul {...root}>
        <TreeNodes nodes={props.data} level={1} tree={parted} />
      </ul>
      <Show when={isMovable()}>
        <div id={instructionsId} hidden>
          {labels().dragDropInstructions}
        </div>
        <VisuallyHidden aria-live="assertive" aria-atomic="true">
          {move.announcement()}
        </VisuallyHidden>
      </Show>
    </>
  ) satisfies JSX.Element;
}

Tree.classes = {
  root: stableClass("Tree", "root"),
  node: stableClass("Tree", "node"),
  subtree: stableClass("Tree", "subtree"),
  label: stableClass("Tree", "label"),
};
Tree.extend = extend<TreeProps>;
Tree.withProps = withProps(Tree);
