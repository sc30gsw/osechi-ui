import * as stylex from "@stylexjs/stylex";
import { createEffect, createMemo, For, merge, onSettled, Show, untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { joinFlatTree, placeInSet } from "#/src/flat-tree-root.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { primaryColors } from "#/src/primary-colors.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import type { FlattenedTreeNodeData, FlatTreeLineState, TreeNodeData } from "#/src/tree-data.ts";
import {
  pressTreeItem,
  pressTreeKey,
  treeCheckedAttribute,
  type TreeItem,
  type TreeItemEvent,
} from "#/src/tree-item.ts";
import { treeLines } from "#/src/tree-lines.stylex.ts";
import type { TreeRow } from "#/src/tree-key-states.ts";
import type { RenderTreeNode, RenderTreeNodePayload } from "#/src/tree-node-payload.ts";
import type { TreeStore } from "#/src/tree-store.ts";

const nestedInLines = ':is([data-with-lines] *):not([data-level="1"])';
const mouse = "@media (hover: hover)";
const focused = ':is([role="treeitem"]:focus-visible > *)';
const selected = ":is([data-selected])";
const plainHover = ":hover:not([data-selected])";

const styles = stylex.create({
  root: {
    outline: "none",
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
  },
  line: {
    borderInlineStartColor: tokens["--osechi-color-border"],
    borderInlineStartStyle: "solid",
    borderInlineStartWidth: "1px",
    display: { default: "none", ":is([data-with-lines] *)": "block" },
    height: { default: "100%", '[data-line="closing"]': treeLines.middle },
    insetBlockStart: 0,
    insetInlineStart: treeLines.column,
    pointerEvents: "none",
    position: "absolute",
    zIndex: 1,
  },
  label: {
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      [plainHover]: { default: null, [mouse]: tokens["--osechi-color-default"] },
      [selected]: primaryColors["1"],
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
    outlineColor: { default: focusRing.color, [selected]: primaryColors["9"] },
    outlineOffset: focusRing.inside,
    outlineStyle: { default: "none", [focused]: "solid" },
    outlineWidth: focusRing.width,
    overflowWrap: "anywhere",
    paddingBlock: "0.375rem",
    paddingInlineEnd: treeLines.edge,
    paddingInlineStart: treeLines.start,
    position: "relative",
    userSelect: "none",
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
  },
});

export type FlatTreeNodeProps = ElementProps<
  "div",
  typeof styles,
  {
    node: TreeNodeData;
    children?: never;
    /** The depth of the node, 1 at the top. */
    level: number;
    /** The value of the node it is in, `null` at the top. */
    parent: string | null;
    hasChildren: boolean;
    expanded: boolean;
    /** The state of the tree, from `createTree`. Call its `initialize` with the data. */
    store: TreeStore;
    /** A press on a node that has children, or Enter, expands or collapses it. */
    expandOnClick?: boolean;
    /** Space expands or collapses a node that has children. */
    expandOnSpace?: boolean;
    /** Space checks or unchecks the node. */
    checkOnSpace?: boolean;
    /** A press on the node, or Enter, selects it. */
    selectOnClick?: boolean;
    /** Renders the row in place of its label. */
    renderNode?: RenderTreeNode;
    /** Every row that `flattenTreeData` gave. With it the keys reach a row that is not rendered, and a screen reader hears the place of the node among those beside it. */
    flatData?: FlattenedTreeNodeData[];
    /** Called with the index in `flatData` of a row that the keys move to and that is not rendered. Scroll the list there: the row takes the focus once it is rendered. */
    onScrollToIndex?: (index: number) => void;
    /** The lines through the row, from `flattenTreeData`. They show in an element with `data-with-lines`. */
    linesPath?: FlatTreeLineState[];
  }
>;

const defaults = defaultsOf<FlatTreeNodeProps>("FlatTreeNode")({
  expandOnClick: true,
  expandOnSpace: true,
});

const rowOf = ({
  node,
  level,
  hasChildren,
  expanded,
}: Omit<FlattenedTreeNodeData, "linesPath" | "parent">): TreeRow => ({
  value: node.value,
  level,
  hasChildren,
  expanded,
});

/**
 * One row of a tree whose rows are rendered as a list, such as a virtualized one. Render one for
 * each row of `flattenTreeData`, in an element with `role="tree"` and `data-tree-root`.
 *
 * ```tsx
 * const tree = createTree();
 * createEffect(data, (nodes) => tree.initialize(nodes));
 * const rows = () => flattenTreeData(data(), tree.expandedState());
 *
 * <div role="tree" data-tree-root aria-label="Files">
 *   <For each={rows()} keyed={(row) => row.node.value}>
 *     {(row) => <FlatTreeNode {...row()} store={tree} flatData={rows()} />}
 *   </For>
 * </div>
 * ```
 */
export function FlatTreeNode(rawProps: FlatTreeNodeProps) {
  const props = withDefaults(defaults, rawProps);
  let element: HTMLDivElement | undefined;
  let member: ReturnType<typeof joinFlatTree> | undefined;
  const value = () => props.node.value;
  const selected = createMemo(() => props.store.selectedState().includes(value()));
  const isLoading = () => props.store.isNodeLoading(value());
  const place = () => placeInSet(props.flatData, value());
  const item = (): TreeItem =>
    untrack(() => ({
      value: value(),
      hasChildren: props.hasChildren,
      store: props.store,
      settings: {
        expandOnClick: props.expandOnClick,
        expandOnSpace: props.expandOnSpace,
        checkOnSpace: props.checkOnSpace,
        selectOnClick: props.selectOnClick,
      },
    }));
  const rows = () => untrack(() => props.flatData)?.map(rowOf) ?? member?.rows() ?? [];

  onSettled(() => {
    if (element === undefined) return undefined;
    member = joinFlatTree(element, () => untrack(() => rowOf(props)));
    return member.leave;
  });
  createEffect(
    () => ({ value: value(), selected: selected() }),
    () => member?.changed(),
    { defer: true },
  );

  const { root, part } = createParts("FlatTreeNode", styles, props, {
    keep: [
      "node",
      "children",
      "level",
      "parent",
      "hasChildren",
      "expanded",
      "store",
      "expandOnClick",
      "expandOnSpace",
      "checkOnSpace",
      "selectOnClick",
      "renderNode",
      "flatData",
      "onScrollToIndex",
      "linesPath",
    ],
    mod: () => ({ value: value(), level: props.level, selected: selected() }),
    keptStyle: () => ({ "--tree-level": props.level }),
  });
  const elementProps = merge(
    part("label", () => ({
      "data-value": value(),
      "data-selected": selected() ? "" : undefined,
    })),
    {
      onClick: (event: MouseEvent) => {
        pressTreeItem(event, item(), rows);
        element?.focus();
      },
    },
  );
  const payload: RenderTreeNodePayload = {
    get level() {
      return props.level;
    },
    get expanded() {
      return props.expanded;
    },
    get hasChildren() {
      return props.hasChildren;
    },
    get selected() {
      return selected();
    },
    get isRoot() {
      return props.level === 1;
    },
    get isLoading() {
      return isLoading();
    },
    get loadError() {
      return props.store.getNodeLoadError(value());
    },
    get node() {
      return props.node;
    },
    get store() {
      return props.store;
    },
    elementProps,
    dragHandleProps: undefined,
  };
  const onKeyDown = (event: TreeItemEvent<KeyboardEvent>) => {
    callHandler(props.onKeyDown, event);
    if (event.defaultPrevented) return;
    pressTreeKey(event, item(), {
      rows,
      focus: (reached, index) => {
        if (member === undefined || member.focus(reached)) return;
        const scroll = untrack(() => props.onScrollToIndex);
        if (scroll === undefined) return;
        member.awaitFocus(reached);
        scroll(index);
      },
    });
  };
  return (
    <div
      {...root}
      ref={[(given: HTMLDivElement) => (element = given), untrack(() => root.ref) ?? []]}
      role="treeitem"
      tabindex={props.tabindex ?? -1}
      aria-level={props.level}
      aria-posinset={place()?.position}
      aria-setsize={place()?.size}
      aria-expanded={props.hasChildren ? (props.expanded ? "true" : "false") : undefined}
      aria-selected={selected() ? "true" : "false"}
      aria-busy={isLoading() ? "true" : undefined}
      aria-checked={props.checkOnSpace ? treeCheckedAttribute(props.store, value()) : undefined}
      onKeyDown={onKeyDown}
      onFocusIn={(event) => {
        callHandler(props.onFocusIn, event);
        if (event.target === event.currentTarget) member?.focused();
      }}
    >
      <For each={props.linesPath}>
        {(state, index) => (
          <Show when={state !== "none"}>
            <span
              {...part("line", () => ({
                "data-line": state,
                style: { "--tree-level": index() + 2 },
              }))}
              aria-hidden="true"
            />
          </Show>
        )}
      </For>
      <Show when={props.renderNode} fallback={<div {...elementProps}>{props.node.label}</div>}>
        {(render) => untrack(render)(payload)}
      </Show>
    </div>
  );
}

FlatTreeNode.classes = {
  root: stableClass("FlatTreeNode", "root"),
  line: stableClass("FlatTreeNode", "line"),
  label: stableClass("FlatTreeNode", "label"),
};
FlatTreeNode.extend = extend<FlatTreeNodeProps>;
FlatTreeNode.withProps = withProps(FlatTreeNode);
