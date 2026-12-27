import { createKept } from "#/src/kept-value.ts";
import type { TreeDragDropPayload } from "#/src/tree-data.ts";
import { claimEvent, type TreeItemEvent, treeKeyOf } from "#/src/tree-item.ts";
import { treeRowIn } from "#/src/tree-row.ts";
import type { TreeLabels } from "#/src/tree-labels.ts";
import {
  type TreeMove,
  treeMoveAfter,
  treeMoveDrops,
  treeMoveFrom,
  type TreeMoveRow,
} from "#/src/tree-move-states.ts";

type MoveOptions = {
  readonly rows: () => readonly TreeMoveRow[];
  readonly allows: (payload: TreeDragDropPayload) => boolean;
  readonly onDrop: (payload: TreeDragDropPayload) => void;
  readonly labels: () => TreeLabels;
  readonly elementOf: (value: string) => HTMLElement | undefined;
};

const pickUpKeys = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
const moveKeys = new Set([...pickUpKeys, "Home", "End"]);

function nameOf(element: HTMLElement | undefined, value: string): string {
  if (element === undefined) return value;
  const label = element.getAttribute("aria-label");
  if (label) return label;
  const read = document.createElement("div");
  for (const node of element.childNodes) {
    const isGroup = node instanceof Element && node.getAttribute("role") === "group";
    if (!isGroup) read.append(node.cloneNode(true));
  }
  for (const hidden of read.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
  return read.textContent.trim();
}

export function createTreeMove({ rows, allows, onDrop, labels, elementOf }: MoveOptions) {
  const move = createKept<TreeMove | null>(null);
  const said = createKept<string>("");
  const named = (value: string) => nameOf(elementOf(value), value);
  const announced = ({ draggedNode, targetNode, position }: TreeDragDropPayload) => ({
    node: named(draggedNode),
    target: named(targetNode),
    position,
  });
  const goTo = (from: TreeMove, key: string): string | undefined => {
    const next = treeMoveAfter(from, key, rows(), allows);
    move.keep(next);
    if (next === from || next.mark === null) return undefined;
    const target = elementOf(next.mark.targetNode);
    if (target !== undefined) treeRowIn(target).scrollIntoView({ block: "nearest" });
    return labels().dragDropMove(announced(next.mark));
  };
  const cancel = () => {
    const from = move.now();
    if (from === null) return;
    move.keep(null);
    said.keep(labels().dragDropCancel(named(from.value)));
  };
  const drop = (from: TreeMove) => {
    const payload = treeMoveDrops(from, rows(), allows);
    if (payload === null) {
      cancel();
      return;
    }
    said.keep(labels().dragDropDrop(announced(payload)));
    move.keep(null);
    onDrop(payload);
  };
  const pickUp = (event: TreeItemEvent<KeyboardEvent>, value: string, key: string): boolean => {
    const asks = (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey;
    if (!asks || !pickUpKeys.has(key)) return false;
    const from = treeMoveFrom(rows(), value);
    if (from === undefined) return false;
    claimEvent(event);
    const start = labels().dragDropStart(named(value));
    said.keep([start, goTo(from, key)].filter(Boolean).join(" "));
    return true;
  };

  return {
    shown: move.shown,
    announcement: said.shown,
    cancelOn: (value: string) => {
      if (move.now()?.value === value) cancel();
    },
    press: (event: TreeItemEvent<KeyboardEvent>, value: string): boolean => {
      if (event.target !== event.currentTarget) return false;
      const key = treeKeyOf(event);
      const from = move.now();
      if (from === null) return pickUp(event, value, key);
      if (from.value !== value) {
        cancel();
        return false;
      }
      if (key === "Tab") return false;
      claimEvent(event);
      if (key === "Escape") cancel();
      else if (key === "Enter") drop(from);
      else if (moveKeys.has(key)) {
        const told = goTo(from, key);
        if (told !== undefined) said.keep(told);
      }
      return true;
    },
  };
}
