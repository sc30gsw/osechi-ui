import { onSettled } from "solid-js";
import { createKept } from "#/src/kept-value.ts";
import type { TreeDragDropPayload } from "#/src/tree-data.ts";
import {
  noTreeDrag,
  type TreeDrag,
  treeDragAfter,
  type TreeDragEvent,
  treeDropOn,
} from "#/src/tree-drag-states.ts";
import { treeDropPosition } from "#/src/tree-drop-position.ts";
import type { TreeItemEvent } from "#/src/tree-item.ts";
import type { TreeStore } from "#/src/tree-store.ts";

type DragOptions = {
  readonly store: TreeStore;
  readonly isMovable: () => boolean;
  readonly byHandle: () => boolean;
  readonly allows: (payload: TreeDragDropPayload) => boolean;
  readonly onDrop: (payload: TreeDragDropPayload) => void;
};

type DraggedOver = {
  readonly value: string;
  readonly hasChildren: boolean;
  readonly expanded: boolean;
};

export function createTreeDrag({ store, isMovable, byHandle, allows, onDrop }: DragOptions) {
  const drag = createKept<TreeDrag>(noTreeDrag());
  const lifted = createKept<string | null>(null);
  let frame = 0;
  const tell = (event: TreeDragEvent) => {
    const next = treeDragAfter(drag.now(), event);
    if (next !== drag.now()) drag.keep(next);
    if (next.dragged === null) lifted.keep(null);
  };
  const release = () => tell({ type: "release" });
  onSettled(() => () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("mouseup", release);
  });

  return {
    shown: drag.shown,
    lifted: lifted.shown,
    grab: (value: string) => {
      tell({ type: "grab", value });
      window.addEventListener("mouseup", release, { once: true });
    },
    handlersFor: (over: () => DraggedOver) => ({
      onDragStart: (event: DragEvent) => {
        if (!isMovable()) return;
        const { value } = over();
        tell({ type: "start", value, byHandle: byHandle() });
        if (drag.now().dragged !== value) return;
        event.stopPropagation();
        if (event.dataTransfer !== null) {
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", value);
        }
        frame = requestAnimationFrame(() => {
          if (drag.now().dragged === value) lifted.keep(value);
        });
      },
      onDragOver: (event: TreeItemEvent<DragEvent>) => {
        const { dragged } = drag.now();
        const { value, ...node } = over();
        if (dragged === null) return;
        const carried = store.getNodePath(value)?.includes(dragged) === true;
        const { top, height } = event.currentTarget.getBoundingClientRect();
        const position = treeDropPosition(event.clientY - top, height, node);
        const isAllowed = !carried && allows({ draggedNode: dragged, targetNode: value, position });
        tell({ type: "over", value, carried, position: isAllowed ? position : "refused" });
        if (!isAllowed) return;
        event.preventDefault();
        event.stopPropagation();
        if (event.dataTransfer !== null) event.dataTransfer.dropEffect = "move";
      },
      onDragLeave: ({ currentTarget, relatedTarget }: TreeItemEvent<DragEvent>) => {
        if (relatedTarget instanceof Node && currentTarget.contains(relatedTarget)) return;
        tell({ type: "leave", value: over().value });
      },
      onDrop: (event: DragEvent) => {
        if (drag.now().dragged === null) return;
        event.preventDefault();
        event.stopPropagation();
        const payload = treeDropOn(drag.now(), over().value);
        tell({ type: "drop" });
        if (payload !== undefined && allows(payload)) onDrop(payload);
      },
      onDragEnd: () => tell({ type: "end" }),
    }),
  };
}
