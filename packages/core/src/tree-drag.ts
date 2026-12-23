import type { TreeDragDropPayload, TreeDragDropPosition } from "#/src/tree-data.ts";

export type TreeDrag = {
  readonly dragged: string | null;
  readonly over: { readonly value: string; readonly position: TreeDragDropPosition } | null;
  readonly handle: string | null;
};

export type TreeDragEvent =
  | { readonly type: "grab"; readonly value: string }
  | { readonly type: "release" }
  | { readonly type: "start"; readonly value: string; readonly byHandle: boolean }
  | {
      readonly type: "over";
      readonly value: string;
      readonly position: TreeDragDropPosition;
      readonly allowed: boolean;
    }
  | { readonly type: "leave"; readonly value: string }
  | { readonly type: "drop" }
  | { readonly type: "end" };

export const noTreeDrag: TreeDrag = { dragged: null, over: null, handle: null };

export function treeDragAfter(drag: TreeDrag, event: TreeDragEvent): TreeDrag {
  switch (event.type) {
    case "grab":
      return { ...drag, handle: event.value };
    case "release":
      return { ...drag, handle: null };
    case "start":
      if (event.byHandle && drag.handle !== event.value) return drag;
      return { ...drag, dragged: event.value, over: null };
    case "over":
      if (drag.dragged === null || drag.dragged === event.value) return drag;
      return {
        ...drag,
        over: event.allowed ? { value: event.value, position: event.position } : null,
      };
    case "leave":
      return drag.over?.value === event.value ? { ...drag, over: null } : drag;
    case "drop":
      return { ...drag, dragged: null, over: null };
    case "end":
      return noTreeDrag;
    default: {
      const exhaustive: never = event;
      return exhaustive;
    }
  }
}

export function treeDropOn(drag: TreeDrag, value: string): TreeDragDropPayload | undefined {
  if (drag.dragged === null || drag.over?.value !== value) return undefined;
  return { draggedNode: drag.dragged, targetNode: value, position: drag.over.position };
}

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
