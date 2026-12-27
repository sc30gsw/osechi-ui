import type { FlattenedTreeNodeData } from "#/src/tree-data.ts";
import type { TreeRow } from "#/src/tree-key-states.ts";
import { writeAttribute } from "#/src/write-attribute.ts";

type FlatRoot = {
  readonly rows: Map<HTMLElement, () => TreeRow>;
  focused: string | undefined;
  awaited: string | undefined;
  isWaiting: boolean;
};

const roots = new WeakMap<Element, FlatRoot>();

function rootOf(element: Element): FlatRoot {
  const known = roots.get(element) ?? {
    rows: new Map(),
    focused: undefined,
    awaited: undefined,
    isWaiting: false,
  };
  roots.set(element, known);
  return known;
}

function listed({ rows }: FlatRoot): (readonly [HTMLElement, TreeRow])[] {
  return [...rows]
    .map(([element, row]) => [element, row()] as const)
    .toSorted(([one], [other]) =>
      one.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    );
}

function moveTabStop(root: FlatRoot): void {
  const all = listed(root);
  const stop =
    all.find(([, { value }]) => value === root.focused) ??
    all.find(([element]) => element.getAttribute("aria-selected") === "true") ??
    all[0];
  for (const entry of all) writeAttribute(entry[0], "tabindex", entry === stop ? "0" : "-1");
}

function updateTabStop(root: FlatRoot): void {
  if (root.isWaiting) return;
  root.isWaiting = true;
  queueMicrotask(() => {
    root.isWaiting = false;
    moveTabStop(root);
  });
}

function focusIfAwaited(place: Element, root: FlatRoot, element: HTMLElement, value: string): void {
  if (root.awaited !== value) return;
  root.awaited = undefined;
  root.focused = value;
  const { activeElement, body } = element.ownerDocument;
  if (activeElement === null || activeElement === body || place.contains(activeElement)) {
    element.focus();
  }
}

export function joinFlatTree(element: HTMLElement, row: () => TreeRow) {
  const place = element.closest("[data-tree-root]") ?? element.parentElement ?? element;
  const root = rootOf(place);
  root.rows.set(element, row);
  updateTabStop(root);
  focusIfAwaited(place, root, element, row().value);
  return {
    rows: () => listed(root).map(([, each]) => each),
    focus: (value: string): boolean => {
      const found = listed(root).find(([, each]) => each.value === value);
      found?.[0].focus();
      return found !== undefined;
    },
    awaitFocus: (value: string) => {
      root.awaited = value;
    },
    focused: () => {
      root.focused = row().value;
      root.awaited = undefined;
      moveTabStop(root);
    },
    changed: () => {
      focusIfAwaited(place, root, element, row().value);
      updateTabStop(root);
    },
    leave: () => {
      root.rows.delete(element);
      updateTabStop(root);
    },
  };
}

type SetPlace = { readonly position: number; readonly size: number };

const placesOf = new WeakMap<readonly FlattenedTreeNodeData[], ReadonlyMap<string, SetPlace>>();

function placesIn(flatData: readonly FlattenedTreeNodeData[]): ReadonlyMap<string, SetPlace> {
  const known = placesOf.get(flatData);
  if (known !== undefined) return known;
  const sets = Map.groupBy(flatData, ({ parent }) => parent);
  const places = new Map(
    [...sets.values()].flatMap((set) =>
      set.map(
        ({ node }, index) => [node.value, { position: index + 1, size: set.length }] as const,
      ),
    ),
  );
  placesOf.set(flatData, places);
  return places;
}

export function placeInSet(
  flatData: readonly FlattenedTreeNodeData[] | undefined,
  value: string,
): SetPlace | undefined {
  return flatData === undefined ? undefined : placesIn(flatData).get(value);
}
