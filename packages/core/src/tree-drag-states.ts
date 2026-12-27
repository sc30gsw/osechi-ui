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
      readonly position: TreeDragDropPosition | "refused";
      readonly carried: boolean;
    }
  | { readonly type: "leave"; readonly value: string }
  | { readonly type: "drop" }
  | { readonly type: "end" };

export function noTreeDrag(): TreeDrag {
  return { dragged: null, over: null, handle: null };
}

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
      if (drag.dragged === null || event.carried) return drag;
      return {
        ...drag,
        over:
          event.position === "refused" ? null : { value: event.value, position: event.position },
      };
    case "leave":
      return drag.over?.value === event.value ? { ...drag, over: null } : drag;
    case "drop":
      return { ...drag, dragged: null, over: null };
    case "end":
      return noTreeDrag();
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
