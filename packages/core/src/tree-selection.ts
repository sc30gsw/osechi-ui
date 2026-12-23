export type TreeSelection = {
  readonly selected: readonly string[];
  readonly anchor: string | null;
};

export type TreeSelectionEvent =
  | { readonly type: "select" | "toggle" | "deselect"; readonly value: string }
  | { readonly type: "range"; readonly value: string; readonly order: readonly string[] }
  | { readonly type: "set"; readonly selected: readonly string[] }
  | { readonly type: "clear" };

function between(order: readonly string[], anchor: string | null, value: string): string[] {
  const ends = [anchor === null ? -1 : order.indexOf(anchor), order.indexOf(value)];
  if (ends.includes(-1)) return [];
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
    case "set":
      return { selected: event.selected, anchor };
    case "clear":
      return { selected: [], anchor: null };
    default: {
      const exhaustive: never = event;
      return exhaustive;
    }
  }
}
