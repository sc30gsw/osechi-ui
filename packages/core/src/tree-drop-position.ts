import type { TreeDragDropPosition } from "#/src/tree-data.ts";

export function treeDropPosition(
  y: number,
  height: number,
  node: { readonly hasChildren: boolean; readonly expanded: boolean },
): TreeDragDropPosition {
  if (!node.hasChildren) return y < height * 0.5 ? "before" : "after";
  if (node.expanded) return y < height * 0.5 ? "before" : "inside";
  if (y < height * 0.25) return "before";
  return y > height * 0.75 ? "after" : "inside";
}
