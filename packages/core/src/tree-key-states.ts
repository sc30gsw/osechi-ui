export type TreeRow = {
  readonly value: string;
  readonly level: number;
  readonly hasChildren: boolean;
  readonly expanded: boolean;
};

export type TreeSelection = {
  readonly selected: readonly string[];
  readonly anchor: string | null;
};

export type TreeSelectionEvent =
  | { readonly type: "select" | "toggle" | "deselect"; readonly value: string }
  | { readonly type: "range"; readonly value: string; readonly order: readonly string[] }
  | { readonly type: "clear" };

export type TreeKeyStep = "expand" | "collapse" | number | undefined;

function parentIndex(rows: readonly TreeRow[], at: number): number {
  return rows.slice(0, at).findLastIndex((row) => row.level < rows[at].level);
}

export function treeKeyStep(key: string, rows: readonly TreeRow[], at: number): TreeKeyStep {
  const row = rows[at];
  switch (key) {
    case "ArrowDown":
      return at + 1;
    case "ArrowUp":
      return at - 1;
    case "Home":
      return 0;
    case "End":
      return rows.length - 1;
    case "ArrowRight":
      if (row.hasChildren && !row.expanded) return "expand";
      return rows[at + 1]?.level > row.level ? at + 1 : undefined;
    case "ArrowLeft":
      return row.hasChildren && row.expanded ? "collapse" : parentIndex(rows, at);
    default:
      return undefined;
  }
}

export function treeRangeStarts(
  { shiftKey }: { readonly shiftKey: boolean },
  { multiple, anchor }: { readonly multiple: boolean; readonly anchor: string | null },
): boolean {
  return shiftKey && multiple && anchor !== null;
}

function between(order: readonly string[], anchor: string | null, value: string): string[] {
  const ends = [anchor === null ? -1 : order.indexOf(anchor), order.indexOf(value)];
  if (ends.includes(-1)) return [value];
  return order.slice(Math.min(...ends), Math.max(...ends) + 1);
}

export function treeSelectionAfter(
  { selected, anchor }: TreeSelection,
  event: TreeSelectionEvent,
  multiple: boolean,
): TreeSelection {
  switch (event.type) {
    case "select":
      if (!multiple) return { selected: [event.value], anchor: event.value };
      return {
        selected: selected.includes(event.value) ? selected : [...selected, event.value],
        anchor: event.value,
      };
    case "toggle":
      if (!selected.includes(event.value)) {
        return treeSelectionAfter({ selected, anchor }, { ...event, type: "select" }, multiple);
      }
      return {
        selected: multiple ? selected.filter((value) => value !== event.value) : [],
        anchor: null,
      };
    case "deselect":
      return {
        selected: selected.filter((value) => value !== event.value),
        anchor: anchor === event.value ? null : anchor,
      };
    case "range":
      return { selected: between(event.order, anchor, event.value), anchor };
    case "clear":
      return { selected: [], anchor: null };
    default: {
      const exhaustive: never = event;
      return exhaustive;
    }
  }
}
