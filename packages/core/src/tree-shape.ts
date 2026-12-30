import type { CheckedNodeStatus, TreeExpandedState, TreeNodeData } from "#/src/tree-data.ts";

export type TreeShape = {
  readonly value: string;
  readonly hasChildren: boolean;
  readonly children: readonly TreeShape[] | undefined;
};

export type TreeIndex = ReadonlyMap<
  string,
  { readonly node: TreeShape; readonly parent: string | null }
>;

export function shapeOf(data: readonly TreeNodeData[]): TreeShape[] {
  return data.map(({ value, hasChildren, children }) => ({
    value,
    hasChildren: Boolean(hasChildren),
    children: Array.isArray(children) ? shapeOf(children) : undefined,
  }));
}

function childrenOf(node: TreeShape): readonly TreeShape[] {
  return node.children ?? [];
}

export function waitsForChildren(node: TreeShape): boolean {
  return node.hasChildren && node.children === undefined;
}

export function hasSameShape(one: readonly TreeShape[], other: readonly TreeShape[]): boolean {
  return (
    one.length === other.length &&
    one.every((node, index) => {
      const beside = other[index];
      return (
        node.value === beside.value &&
        node.hasChildren === beside.hasChildren &&
        (node.children === undefined) === (beside.children === undefined) &&
        hasSameShape(childrenOf(node), childrenOf(beside))
      );
    })
  );
}

export function indexOf(data: readonly TreeShape[]): TreeIndex {
  const index = new Map<string, { node: TreeShape; parent: string | null }>();
  const add = (nodes: readonly TreeShape[], parent: string | null) => {
    for (const node of nodes) {
      if (!index.has(node.value)) index.set(node.value, { node, parent });
      add(childrenOf(node), node.value);
    }
  };
  add(data, null);
  return index;
}

export function pathTo(index: TreeIndex, value: string): string[] | null {
  if (!index.has(value)) return null;
  const path: string[] = [];
  for (let at: string | null = value; at !== null; at = index.get(at)?.parent ?? null) {
    path.unshift(at);
  }
  return path;
}

function leavesOf(node: TreeShape): string[] {
  const children = childrenOf(node);
  return children.length === 0 ? [node.value] : children.flatMap(leavesOf);
}

export function allLeavesOf(data: readonly TreeShape[]): string[] {
  return data.flatMap(leavesOf);
}

export function leavesUnder(index: TreeIndex, value: string): string[] {
  const placed = index.get(value);
  return placed === undefined ? [] : leavesOf(placed.node);
}

export function checkedLeavesOf(index: TreeIndex, checked: readonly string[]): string[] {
  const leaves = checked.flatMap((value) => {
    const placed = index.get(value);
    return placed === undefined ? [value] : leavesOf(placed.node);
  });
  return [...new Set(leaves)];
}

export function withEveryNode(state: TreeExpandedState, index: TreeIndex): TreeExpandedState {
  const missing = [...index.keys()].filter((value) => !Object.hasOwn(state, value));
  if (missing.length === 0) return state;
  return { ...state, ...Object.fromEntries(missing.map((value) => [value, false])) };
}

export function checkedStatusesOf(
  data: readonly TreeShape[],
  checked: readonly string[],
): CheckedNodeStatus[] {
  const given = new Set(checked);
  const statuses: CheckedNodeStatus[] = [];
  const read = (node: TreeShape): CheckedNodeStatus | undefined => {
    const children = childrenOf(node);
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
