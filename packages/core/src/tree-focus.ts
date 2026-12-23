export type TreeArrow = "forward" | "backward" | "up" | "down";

export type TreeArrowStep =
  | "expand"
  | "collapse"
  | "first-child"
  | "parent"
  | "previous"
  | "next"
  | "none";

type FocusedNode = {
  readonly expanded: boolean;
  readonly hasChildren: boolean;
  readonly nested: boolean;
};

export type TreeRow = {
  readonly value: string;
  readonly parent: string | null;
};

export function treeArrowOf(key: string, rightToLeft: boolean): TreeArrow | undefined {
  switch (key) {
    case "ArrowUp":
      return "up";
    case "ArrowDown":
      return "down";
    case "ArrowRight":
      return rightToLeft ? "backward" : "forward";
    case "ArrowLeft":
      return rightToLeft ? "forward" : "backward";
    default:
      return undefined;
  }
}

export function treeArrowStep(arrow: TreeArrow, node: FocusedNode): TreeArrowStep {
  switch (arrow) {
    case "up":
      return "previous";
    case "down":
      return "next";
    case "forward":
      return node.expanded ? "first-child" : "expand";
    case "backward":
      if (node.expanded && node.hasChildren) return "collapse";
      return node.nested ? "parent" : "none";
    default: {
      const exhaustive: never = arrow;
      return exhaustive;
    }
  }
}

export function treeRowReached(
  rows: readonly TreeRow[],
  from: string,
  step: TreeArrowStep,
): string | undefined {
  const at = rows.findIndex((row) => row.value === from);
  if (at === -1) return undefined;
  switch (step) {
    case "previous":
      return rows[at - 1]?.value;
    case "next":
      return rows[at + 1]?.value;
    case "first-child":
      return rows[at + 1]?.parent === from ? rows[at + 1].value : undefined;
    case "parent":
      return rows[at].parent ?? undefined;
    case "expand":
    case "collapse":
    case "none":
      return undefined;
    default: {
      const exhaustive: never = step;
      return exhaustive;
    }
  }
}
