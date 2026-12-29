import type { Accessor } from "solid-js";
import type { MaybeAccessor } from "#/src/access.ts";
import type { CheckedNodeStatus, TreeExpandedState, TreeNodeData } from "#/src/tree-data.ts";

/** @public */
export type TreeScrollToOptions = {
  /** On unless `false`: collapsed nodes above the node expand first. */
  autoExpand?: boolean;
  /** Where the node ends up in its scroll container, `nearest` unless given. */
  block?: ScrollLogicalPosition;
  /** How it is scrolled to, `auto` unless given. */
  behavior?: ScrollBehavior;
};

/** @public */
export type TreeStoreOptions = {
  /** Which nodes start expanded while `expandedState` is not given. */
  initialExpandedState?: TreeExpandedState;
  /** Which nodes are expanded. Giving it makes the expanded state controlled. */
  expandedState?: MaybeAccessor<TreeExpandedState | undefined>;
  /** Called with the expanded state each change asks for. */
  onExpandedStateChange?: (expandedState: TreeExpandedState) => void;
  /** The nodes that start selected while `selectedState` is not given. */
  initialSelectedState?: string[];
  /** The selected nodes. Giving it makes the selection controlled. */
  selectedState?: MaybeAccessor<string[] | undefined>;
  /** Called with the selected nodes each change asks for. */
  onSelectedStateChange?: (selectedState: string[]) => void;
  /** The nodes that start checked while `checkedState` is not given. */
  initialCheckedState?: string[];
  /** The checked nodes. Giving it makes the checked state controlled. */
  checkedState?: MaybeAccessor<string[] | undefined>;
  /** Called with the checked nodes each change asks for: the ones without children, or any node with `checkStrictly`. */
  onCheckedStateChange?: (checkedState: string[]) => void;
  /** Lets several nodes be selected at a time. */
  multiple?: MaybeAccessor<boolean | undefined>;
  /** Called with the value of a node that expands. `expandAllNodes` and `setExpandedState` do not call it. */
  onNodeExpand?: (value: string) => void;
  /** Called with the value of a node that collapses. `collapseAllNodes` and `setExpandedState` do not call it. */
  onNodeCollapse?: (value: string) => void;
  /** Loads the children of a node with `hasChildren` and no `children`, when it expands and they are not loaded. Add them to the data, for example with `mergeAsyncChildren`, before the promise settles. */
  onLoadChildren?: (value: string) => Promise<void>;
  /** Checks each node by itself: a node changes neither those above it nor those in it. */
  checkStrictly?: MaybeAccessor<boolean | undefined>;
};

/** @public */
export type TreeStore = {
  readonly checkStrictly: Accessor<boolean>;
  readonly multiple: Accessor<boolean>;
  /** Whether each node is expanded, by value. */
  readonly expandedState: Accessor<TreeExpandedState>;
  /** The values of the selected nodes. */
  readonly selectedState: Accessor<string[]>;
  /** The values of the checked nodes. */
  readonly checkedState: Accessor<string[]>;
  /** Where a range selected with Shift starts: the node last selected by itself, or `null`. */
  readonly anchorNode: Accessor<string | null>;
  /** The expanded state as it is at the call, before the page has updated and without being tracked. */
  getExpandedState: () => TreeExpandedState;
  /** The selected nodes as they are at the call, before the page has updated and without being tracked. */
  getSelectedState: () => string[];
  /** The checked nodes as they are at the call, before the page has updated and without being tracked. */
  getCheckedState: () => string[];
  /** The anchor as it is at the call, before the page has updated and without being tracked. */
  getAnchorNode: () => string | null;
  /** Tells the store the data. `Tree` calls it; beside `FlatTreeNode`, call it in an effect with the data of the tree. */
  initialize: (data: TreeNodeData[]) => void;
  toggleExpanded: (value: string) => void;
  collapse: (value: string) => void;
  expand: (value: string) => void;
  expandAllNodes: () => void;
  collapseAllNodes: () => void;
  /** Takes the expanded state, or a function that is given the one at the call and returns the next. */
  setExpandedState: (
    value: TreeExpandedState | ((previous: TreeExpandedState) => TreeExpandedState),
  ) => void;
  toggleSelected: (value: string) => void;
  /** Selects a node: beside the selected ones with `multiple`, in their place otherwise. */
  select: (value: string) => void;
  deselect: (value: string) => void;
  clearSelected: () => void;
  /** Takes the selected nodes, or a function that is given the ones at the call and returns the next. */
  setSelectedState: (value: string[] | ((previous: string[]) => string[])) => void;
  /** Checks a node and everything in it, or the node alone with `checkStrictly`. */
  checkNode: (value: string) => void;
  /** Unchecks a node and everything in it, or the node alone with `checkStrictly`. */
  uncheckNode: (value: string) => void;
  checkAllNodes: () => void;
  uncheckAllNodes: () => void;
  /** Takes the checked nodes, or a function that is given the ones at the call and returns the next. */
  setCheckedState: (value: string[] | ((previous: string[]) => string[])) => void;
  /** Every node that is checked or that holds a checked one. With `checkStrictly`, only the checked ones. */
  getCheckedNodes: () => CheckedNodeStatus[];
  isNodeChecked: (value: string) => boolean;
  /** Whether some, but not all, of what the node holds is checked. Never with `checkStrictly`. */
  isNodeIndeterminate: (value: string) => boolean;
  isNodeLoading: (value: string) => boolean;
  /** What the last load of the node's children failed with, or `null`. */
  getNodeLoadError: (value: string) => Error | null;
  /** Loads the children of a node with `onLoadChildren`, unless they are loading or loaded. */
  loadNode: (value: string) => Promise<void>;
  /** Forgets that a node's children are loaded, and its error, so that the next expand loads them again. */
  invalidateNode: (value: string) => void;
  /** The values from the top of the tree down to the node, or `null` when the data lacks it. */
  getNodePath: (value: string) => string[] | null;
  /** Expands every node above the node, and leaves the node as it is. */
  expandParents: (value: string) => void;
  /** Scrolls a node of `Tree` into view, once the nodes above it are expanded and rendered. A node that the data lacks is waited for until the data next changes. */
  scrollTo: (value: string, options?: TreeScrollToOptions) => void;
  /** Tells the store the element of the tree, for `scrollTo`. `Tree` calls it. */
  registerRoot: (element: HTMLElement) => () => void;
  /** Scrolls to the node that `scrollTo` waits for, if it is rendered. `Tree` calls it when the page has updated. */
  applyPendingScroll: () => void;
};
