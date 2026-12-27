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
  /** Spread them on the element that shows the node: they hold its `class`, its `style`, its `id`, what a press does and, with `onDragDrop`, what a drag does. */
  readonly elementProps: RootGiven;
  /** Spread them on the element a drag starts from. `undefined` without `withDragHandle` or `onDragDrop`. */
  readonly dragHandleProps: TreeDragHandleProps | undefined;
};

/**
 * Renders the row of a node. Read the payload where it is used, and do not destructure it, so that the row follows its changes.
 * @public
 */
export type RenderTreeNode = (payload: RenderTreeNodePayload) => JSX.Element;
