import { isRTL } from "#/src/headless.ts";
import {
  treeKeyStep,
  treeRangeStarts,
  type TreeRow,
  treeSelectionAfter,
} from "#/src/tree-key-states.ts";
import type { TreeStore } from "#/src/tree-store.ts";

export type TreeItemEvent<Given extends Event> = Given & { readonly currentTarget: HTMLElement };

export type TreeItemSettings = {
  readonly expandOnClick?: boolean;
  readonly selectOnClick?: boolean;
  readonly expandOnSpace?: boolean;
  readonly checkOnSpace?: boolean;
  readonly allowRangeSelection?: boolean;
};

export type TreeItem = {
  readonly value: string;
  readonly hasChildren: boolean;
  readonly store: TreeStore;
  readonly settings: TreeItemSettings;
};

export type TreeRows = {
  readonly rows: () => readonly TreeRow[];
  readonly focus: (value: string, index: number) => void;
};

const navigationKeys = new Set(["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Home", "End"]);

const mirrored: Readonly<Record<string, string>> = {
  ArrowLeft: "ArrowRight",
  ArrowRight: "ArrowLeft",
};

export function treeKeyOf(event: TreeItemEvent<KeyboardEvent>): string {
  const mirror = mirrored[event.key];
  return mirror !== undefined && isRTL(event.currentTarget) ? mirror : event.key;
}

export function claimEvent(event: Event): void {
  event.stopPropagation();
  event.preventDefault();
}

function selectsRange(event: { readonly shiftKey: boolean }, { store, settings }: TreeItem) {
  return (
    settings.allowRangeSelection === true &&
    treeRangeStarts(event, { multiple: store.multiple(), anchor: store.getAnchorNode() })
  );
}

function selectRange({ store }: TreeItem, rows: readonly TreeRow[], value: string): void {
  const { selected } = treeSelectionAfter(
    { selected: store.getSelectedState(), anchor: store.getAnchorNode() },
    { type: "range", value, order: rows.map((row) => row.value) },
    store.multiple(),
  );
  store.setSelectedState([...selected]);
}

function activate({ value, hasChildren, store, settings }: TreeItem): void {
  if (settings.expandOnClick && hasChildren) store.toggleExpanded(value);
  if (settings.selectOnClick) store.select(value);
}

export function pressTreeItem(event: MouseEvent, item: TreeItem, rows: TreeRows["rows"]): void {
  event.stopPropagation();
  if (selectsRange(event, item)) selectRange(item, rows(), item.value);
  else activate(item);
}

function pressSpace(event: KeyboardEvent, { value, hasChildren, store, settings }: TreeItem): void {
  const { expandOnSpace, checkOnSpace } = settings;
  if (!expandOnSpace && !checkOnSpace) return;
  claimEvent(event);
  if (expandOnSpace && hasChildren) store.toggleExpanded(value);
  if (!checkOnSpace) return;
  if (store.isNodeChecked(value)) store.uncheckNode(value);
  else store.checkNode(value);
}

export function pressTreeKey(
  event: TreeItemEvent<KeyboardEvent>,
  item: TreeItem,
  { rows, focus }: TreeRows,
): void {
  if (event.target !== event.currentTarget) return;
  if (event.key === "Enter") {
    claimEvent(event);
    activate(item);
    return;
  }
  if (event.key === " ") {
    pressSpace(event, item);
    return;
  }
  const key = treeKeyOf(event);
  if (!navigationKeys.has(key) || event.altKey || event.ctrlKey || event.metaKey) return;
  claimEvent(event);
  const listed = rows();
  const at = listed.findIndex(({ value }) => value === item.value);
  const step = at === -1 ? undefined : treeKeyStep(key, listed, at);
  if (step === "expand") item.store.expand(item.value);
  else if (step === "collapse") item.store.collapse(item.value);
  else if (step !== undefined && listed[step] !== undefined) {
    const { value } = listed[step];
    focus(value, step);
    if ((key === "ArrowDown" || key === "ArrowUp") && selectsRange(event, item)) {
      selectRange(item, listed, value);
    }
  }
}

export function treeCheckedAttribute(store: TreeStore, value: string): "true" | "false" | "mixed" {
  if (store.isNodeChecked(value)) return "true";
  return store.isNodeIndeterminate(value) ? "mixed" : "false";
}
