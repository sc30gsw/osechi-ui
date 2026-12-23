import type { JSX } from "@solidjs/web";

/** @public */
export type TreeNodeData = {
  /** What the node shows. Typeahead and `filterTreeData` read it when it is a string. */
  label: JSX.Element;
  /** Names the node, unique in the tree. */
  value: string;
  /** Data of your own for `renderNode`. Nothing reads it. */
  nodeProps?: Record<string, unknown>;
  children?: TreeNodeData[];
  /** Marks a node whose children load when it expands. */
  hasChildren?: boolean;
};

/** @public */
export type TreeExpandedState = Record<string, boolean>;

/** @public */
export type CheckedNodeStatus = {
  checked: boolean;
  indeterminate: boolean;
  hasChildren: boolean;
  value: string;
};

/** @public */
export type TreeNodeFilter = (query: string, node: TreeNodeData) => boolean;

/** @public */
export type TreeDragDropPosition = "before" | "after" | "inside";

/** @public */
export type TreeDragDropPayload = {
  /** The value of the dragged node. */
  draggedNode: string;
  /** The value of the node it is dropped on. */
  targetNode: string;
  /** Where it goes: before the target, after it, or inside it as its last child. */
  position: TreeDragDropPosition;
};

/** @public */
export type FlatTreeLineState = "continuing" | "closing" | "none";

/** @public */
export type FlattenedTreeNodeData = {
  node: TreeNodeData;
  /** The depth of the node, 1 at the top. */
  level: number;
  /** The value of the node it is in, `null` at the top. */
  parent: string | null;
  hasChildren: boolean;
  expanded: boolean;
  /** One entry for each level from 2 to the node's: a line that goes on through this row, one that ends at it, or none. */
  linesPath: FlatTreeLineState[];
};

export function loadedChildrenOf(node: TreeNodeData): readonly TreeNodeData[] {
  return Array.isArray(node.children) ? node.children : [];
}

export function isBranch(node: TreeNodeData): boolean {
  return loadedChildrenOf(node).length > 0 || Boolean(node.hasChildren);
}

export function waitsForChildren(node: TreeNodeData): boolean {
  return Boolean(node.hasChildren) && !Array.isArray(node.children);
}

export function isExpandedIn(state: TreeExpandedState, value: string): boolean {
  return Object.hasOwn(state, value) && state[value];
}

function* walk(data: readonly TreeNodeData[]): Generator<TreeNodeData, undefined> {
  for (const node of data) {
    yield node;
    yield* walk(loadedChildrenOf(node));
  }
}

export function valuesOf(data: readonly TreeNodeData[]): string[] {
  return Array.from(walk(data), ({ value }) => value);
}

export function leavesOf(data: readonly TreeNodeData[]): string[] {
  return Array.from(walk(data))
    .filter((node) => loadedChildrenOf(node).length === 0)
    .map(({ value }) => value);
}

export function findNode(data: readonly TreeNodeData[], value: string): TreeNodeData | undefined {
  for (const node of walk(data)) if (node.value === value) return node;
  return undefined;
}

export function leavesUnder(data: readonly TreeNodeData[], value: string): string[] {
  const node = findNode(data, value);
  return node === undefined ? [] : leavesOf([node]);
}

export function isInside(data: readonly TreeNodeData[], ancestor: string, value: string): boolean {
  const node = findNode(data, ancestor);
  return node !== undefined && valuesOf(loadedChildrenOf(node)).includes(value);
}

export function expandedStateOf(
  data: readonly TreeNodeData[],
  isExpanded: (value: string) => boolean,
): TreeExpandedState {
  return Object.fromEntries(valuesOf(data).map((value) => [value, isExpanded(value)]));
}

export function checkedStatusesOf(
  data: readonly TreeNodeData[],
  checked: readonly string[],
): CheckedNodeStatus[] {
  const given = new Set(checked);
  const statuses: CheckedNodeStatus[] = [];
  const read = (node: TreeNodeData): CheckedNodeStatus | undefined => {
    const children = loadedChildrenOf(node);
    if (children.length === 0) {
      if (!given.has(node.value)) return undefined;
      const status = {
        checked: true,
        indeterminate: false,
        value: node.value,
        hasChildren: false,
      };
      statuses.push(status);
      return status;
    }
    const known = children.map(read).filter((status) => status !== undefined);
    if (known.length === 0) return undefined;
    const all = known.length === children.length && known.every((status) => status.checked);
    const status = { checked: all, indeterminate: !all, value: node.value, hasChildren: true };
    statuses.push(status);
    return status;
  };
  for (const node of data) read(node);
  return statuses;
}

/**
 * The expanded state with the listed nodes open and every other node of `data` closed, or with all of them open for `"*"`.
 * @public
 */
export function getTreeExpandedState(
  data: TreeNodeData[],
  expandedNodesValues: string[] | "*",
): TreeExpandedState {
  if (expandedNodesValues === "*") return expandedStateOf(data, () => true);
  return {
    ...expandedStateOf(data, () => false),
    ...Object.fromEntries(expandedNodesValues.map((value) => [value, true])),
  };
}

/**
 * Whether the label, or the value of a node whose label is no string, holds the query, whatever its case.
 * @public
 */
export function defaultTreeNodeFilter(query: string, node: TreeNodeData): boolean {
  const label = typeof node.label === "string" ? node.label : node.value;
  return label.toLowerCase().includes(query.toLowerCase().trim());
}

/**
 * The nodes that match `query`, each with the nodes above it. A matching node keeps all its children when none of them matches.
 * @public
 */
export function filterTreeData(
  data: TreeNodeData[],
  query: string,
  filter: TreeNodeFilter = defaultTreeNodeFilter,
): TreeNodeData[] {
  if (query.trim() === "") return data;
  return data.flatMap((node) => {
    const children = filterTreeData([...loadedChildrenOf(node)], query, filter);
    const matches = filter(query, node);
    if (children.length > 0) return [{ ...node, children }];
    return matches ? [{ ...node }] : [];
  });
}

/**
 * The data with `children` given to the node `parentValue`, whose `hasChildren` is dropped. Nodes outside its path keep their identity.
 * @public
 */
export function mergeAsyncChildren(
  data: TreeNodeData[],
  parentValue: string,
  children: TreeNodeData[],
): TreeNodeData[] {
  const merged = data.map((node) => {
    if (node.value === parentValue) {
      const { hasChildren: _loaded, ...rest } = node;
      return { ...rest, children };
    }
    if (!Array.isArray(node.children)) return node;
    const within = mergeAsyncChildren(node.children, parentValue, children);
    return within === node.children ? node : { ...node, children: within };
  });
  return merged.some((node, index) => node !== data[index]) ? merged : data;
}

function without(data: TreeNodeData[], value: string): TreeNodeData[] {
  return data
    .filter((node) => node.value !== value)
    .map((node) => {
      if (findNode(loadedChildrenOf(node), value) === undefined) return node;
      return { ...node, children: without([...loadedChildrenOf(node)], value) };
    });
}

function placed(data: TreeNodeData[], node: TreeNodeData, to: TreeDragDropPayload): TreeNodeData[] {
  return data.flatMap((each) => {
    if (each.value !== to.targetNode) {
      return each.children ? [{ ...each, children: placed(each.children, node, to) }] : [each];
    }
    if (to.position === "before") return [node, each];
    if (to.position === "after") return [each, node];
    return [{ ...each, children: [...loadedChildrenOf(each), node] }];
  });
}

/**
 * The data with one node moved as `payload` says, such as the payload of `onDragDrop`. A move onto itself, into its own children, or of or to a node that `data` lacks gives `data` back.
 * @public
 */
export function moveTreeNode(data: TreeNodeData[], payload: TreeDragDropPayload): TreeNodeData[] {
  const { draggedNode, targetNode } = payload;
  const dragged = findNode(data, draggedNode);
  if (
    dragged === undefined ||
    draggedNode === targetNode ||
    findNode(data, targetNode) === undefined ||
    isInside(data, draggedNode, targetNode)
  ) {
    return data;
  }
  return placed(without(data, draggedNode), { ...dragged }, payload);
}

function lineStates(lastOnPath: readonly boolean[]): FlatTreeLineState[] {
  return lastOnPath.slice(1).map((isLast, index, below) => {
    if (index === below.length - 1) return isLast ? "closing" : "continuing";
    return isLast ? "none" : "continuing";
  });
}

function flattened(
  data: readonly TreeNodeData[],
  expandedState: TreeExpandedState,
  parent: string | null,
  lastAbove: readonly boolean[],
): FlattenedTreeNodeData[] {
  return data.flatMap((node, index) => {
    const lastOnPath = [...lastAbove, index === data.length - 1];
    const expanded = isExpandedIn(expandedState, node.value);
    const row = {
      node,
      level: lastOnPath.length,
      parent,
      hasChildren: isBranch(node),
      expanded,
      linesPath: lineStates(lastOnPath),
    };
    if (!expanded) return [row];
    return [row, ...flattened(loadedChildrenOf(node), expandedState, node.value, lastOnPath)];
  });
}

/**
 * The rows of the tree that show, top to bottom, for a list of `FlatTreeNode`. Each row is the props of one.
 * @public
 */
export function flattenTreeData(
  data: TreeNodeData[],
  expandedState: TreeExpandedState,
): FlattenedTreeNodeData[] {
  return flattened(data, expandedState, null, []);
}
