import type { JSX } from "@solidjs/web";
import type { RootGiven } from "#/src/part-props.ts";
import type { TreeNodeData } from "#/src/tree-data.ts";
import type { TreeStore } from "#/src/tree-store.ts";

/** @public */
export type TreeDragHandleProps = {
  readonly onMouseDown: () => void;
  readonly tabindex: -1;
  readonly "aria-hidden": "true";
};

/** @public */
export type RenderTreeNodePayload = {
  /** The depth of the node, 1 at the top. */
  readonly level: number;
  readonly expanded: boolean;
  /** Whether the node has children, or `hasChildren` in the data. */
  readonly hasChildren: boolean;
  readonly selected: boolean;
  /** Whether the node is at the top of the tree. */
  readonly isRoot: boolean;
  /** Whether the children of the node are loading. */
  readonly isLoading: boolean;
  /** What the last load of the node's children failed with, or `null`. */
  readonly loadError: Error | null;
  /** The node, as it is in the data. */
  readonly node: TreeNodeData;
  readonly store: TreeStore;
  /** Spread them on the element that shows the node: they hold its `class`, its `style` and what a press does. In `Tree` they also hold its `id` and, with `onDragDrop`, what a drag does. */
  readonly elementProps: RootGiven;
  /** Spread them on the element a drag starts from. `undefined` unless `Tree` has both `withDragHandle` and `onDragDrop`. */
  readonly dragHandleProps: TreeDragHandleProps | undefined;
};

/**
 * Renders the row of a node. Read the payload where it is used, and do not destructure it, so that the row follows its changes.
 * @public
 */
export type RenderTreeNode = (payload: RenderTreeNodePayload) => JSX.Element;

export function treeNodePayload(row: {
  readonly node: () => TreeNodeData;
  readonly level: () => number;
  readonly store: () => TreeStore;
  readonly expanded: () => boolean;
  readonly hasChildren: () => boolean;
  readonly selected: () => boolean;
  readonly elementProps: RootGiven;
  readonly dragHandleProps?: () => TreeDragHandleProps | undefined;
}): RenderTreeNodePayload {
  return {
    get level() {
      return row.level();
    },
    get expanded() {
      return row.expanded();
    },
    get hasChildren() {
      return row.hasChildren();
    },
    get selected() {
      return row.selected();
    },
    get isRoot() {
      return row.level() === 1;
    },
    get isLoading() {
      return row.store().isNodeLoading(row.node().value);
    },
    get loadError() {
      return row.store().getNodeLoadError(row.node().value);
    },
    get node() {
      return row.node();
    },
    get store() {
      return row.store();
    },
    elementProps: row.elementProps,
    get dragHandleProps() {
      return row.dragHandleProps?.();
    },
  };
}
