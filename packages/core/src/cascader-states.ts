import {
  type CascaderNode,
  type CascaderPath,
  isLastLevel,
  listedNodes,
  nodesAlong,
  pathOf,
} from "#/src/cascader-data.ts";
import {
  firstIndex,
  lastIndex,
  nextIndex,
  noOption,
  previousIndex,
} from "#/src/combobox-states.ts";

export type CascaderMove = "next" | "previous" | "first" | "last" | "into" | "back";

export type CascaderPlace = {
  readonly along: readonly CascaderNode[];
  readonly columns: readonly (readonly CascaderNode[])[];
  readonly level: number;
  readonly column: readonly CascaderNode[];
  readonly current: CascaderNode | undefined;
  readonly index: number;
};

export function placeOf(nodes: readonly CascaderNode[], path: CascaderPath): CascaderPlace {
  const along = nodesAlong(nodes, path);
  const level = Math.max(0, along.length - 1);
  const columns = [nodes, ...along.slice(0, -1).map(({ children }) => children)];
  const column = columns[level] ?? nodes;
  const current = along[level];
  return {
    along,
    columns,
    level,
    column,
    current,
    index: current === undefined ? noOption : column.indexOf(current),
  };
}

export function pathInto(node: CascaderNode): CascaderPath {
  const first = node.children[firstIndex(listedNodes(node.children))];
  return pathOf(first ?? node);
}

function indexOnceMoved(
  move: Exclude<CascaderMove, "into" | "back">,
  { column, index }: CascaderPlace,
): number {
  const listed = listedNodes(column);
  switch (move) {
    case "next":
      return nextIndex(index, listed, false);
    case "previous":
      return previousIndex(index === noOption ? column.length : index, listed, false);
    case "first":
      return firstIndex(listed);
    case "last":
      return lastIndex(listed);
    default: {
      const exhaustive: never = move;
      return exhaustive;
    }
  }
}

export function pathOnceMoved(
  nodes: readonly CascaderNode[],
  path: CascaderPath,
  move: CascaderMove,
): CascaderPath {
  const place = placeOf(nodes, path);
  const { current } = place;
  if (move === "back") return path.length > 1 ? path.slice(0, -1) : path;
  if (move === "into") {
    return current === undefined || current.disabled ? path : pathInto(current);
  }
  const node = place.column[indexOnceMoved(move, place)];
  return node === undefined ? path : pathOf(node);
}

export function answerToChoice(
  node: CascaderNode,
  changeOnSelect: boolean,
): { readonly path: CascaderPath; readonly submits: boolean; readonly staysOpen: boolean } {
  const isLeaf = isLastLevel(node);
  return { path: pathInto(node), submits: isLeaf || changeOnSelect, staysOpen: !isLeaf };
}

export type ColumnWindow = {
  readonly start: number;
  readonly end: number;
  readonly after: number;
};

export function columnWindow(total: number, most: number, back: number): ColumnWindow {
  const shown = most > 0 ? most : total;
  const latestStart = Math.max(0, total - shown);
  const start = Math.max(0, latestStart - Math.max(0, back));
  const end = Math.min(total, start + shown);
  return { start, end, after: total - end };
}
