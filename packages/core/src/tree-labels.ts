import type { TreeDragDropPosition } from "#/src/tree-data.ts";

/** @public */
export type TreeDragDropAnnouncementPayload = {
  /** The text of the moved node. */
  node: string;
  /** The text of the node it is placed by. */
  target: string;
  position: TreeDragDropPosition;
};

/** @public */
export type TreeLabels = {
  /** How to move a node by the keyboard, which a screen reader reads with each node while `onDragDrop` is given. */
  dragDropInstructions: string;
  /** Announced when the keyboard picks a node up. */
  dragDropStart: (node: string) => string;
  /** Announced when the place it would be dropped at changes. */
  dragDropMove: (payload: TreeDragDropAnnouncementPayload) => string;
  /** Announced when it is dropped. */
  dragDropDrop: (payload: TreeDragDropAnnouncementPayload) => string;
  /** Announced when the move is cancelled. */
  dragDropCancel: (node: string) => string;
};

export const defaultTreeLabels: TreeLabels = {
  dragDropInstructions:
    "To move this item, press an arrow key while holding Control or Command. Press Enter to drop, Escape to cancel.",
  dragDropStart: (node) =>
    `Picked up ${node}. Use arrow keys to move, Enter to drop, Escape to cancel.`,
  dragDropMove: ({ node, target, position }) => `${node} ${position} ${target}`,
  dragDropDrop: ({ node, target, position }) => `Dropped ${node} ${position} ${target}`,
  dragDropCancel: (node) => `Move cancelled, ${node} returned to its original position`,
};
