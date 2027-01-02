import type { TreeDragDropPayload } from "#/src/tree-data.ts";
import type { TreeRow } from "#/src/tree-key-states.ts";

export type TreeMoveRow = Pick<TreeRow, "value" | "level" | "hasChildren">;

type Slot = { readonly gap: number; readonly depth: number };

export type TreeMove = {
  readonly value: string;
  readonly slot: Slot;
  readonly mark: TreeDragDropPayload | null;
};

type Allows = (payload: TreeDragDropPayload) => boolean;

type Place = {
  readonly rows: readonly TreeMoveRow[];
  readonly start: Slot;
  readonly value: string;
  readonly allows: Allows;
};

const sameSlot = (one: Slot, other: Slot) => one.gap === other.gap && one.depth === other.depth;

function placeOf(rows: readonly TreeMoveRow[], value: string, allows: Allows): Place | undefined {
  const gap = rows.findIndex((row) => row.value === value);
  if (gap === -1) return undefined;
  const depth = rows[gap].level;
  const after = rows.findIndex((row, index) => index > gap && row.level <= depth);
  return {
    rows: [...rows.slice(0, gap), ...rows.slice(after === -1 ? rows.length : after)],
    start: { gap, depth },
    value,
    allows,
  };
}

function lastAt(rows: readonly TreeMoveRow[], before: number, level: number): number {
  const index = rows.slice(0, before).findLastIndex((row) => row.level <= level);
  return rows[index]?.level === level ? index : -1;
}

function payloadAt(
  { rows, value, allows }: Place,
  { gap, depth }: Slot,
): TreeDragDropPayload | null {
  const to = (target: TreeMoveRow, position: TreeDragDropPayload["position"]) => ({
    draggedNode: value,
    targetNode: target.value,
    position,
  });
  if (rows[gap]?.level === depth) return to(rows[gap], "before");
  const above = rows[gap - 1];
  if (above === undefined) return null;
  if (depth === above.level + 1) return to(above, "inside");
  const sibling = lastAt(rows, gap, depth);
  if (sibling === -1) return null;
  const after = to(rows[sibling], "after");
  const parent = lastAt(rows, sibling, depth - 1);
  if (parent === -1 || allows(after)) return after;
  const inside = to(rows[parent], "inside");
  return allows(inside) ? inside : after;
}

function depthsAt(place: Place, gap: number): number[] {
  const { rows, start, allows } = place;
  const least = rows[gap]?.level ?? 1;
  const above = rows[gap - 1];
  const most = above === undefined ? 1 : above.level + (above.hasChildren ? 1 : 0);
  return Array.from({ length: Math.max(least, most) - least + 1 }, (_, index) => least + index)
    .map((depth) => ({ gap, depth }))
    .filter((slot) => {
      const payload = payloadAt(place, slot);
      return sameSlot(slot, start) || (payload !== null && allows(payload));
    })
    .map(({ depth }) => depth);
}

function nearest(depths: readonly number[], depth: number): number {
  return depths.reduce((best, each) =>
    Math.abs(each - depth) < Math.abs(best - depth) ? each : best,
  );
}

function gapsFor(key: string, gap: number, last: number): number[] {
  const above = Array.from({ length: gap }, (_, index) => index);
  const below = Array.from({ length: Math.max(0, last - gap) }, (_, index) => gap + 1 + index);
  switch (key) {
    case "ArrowUp":
      return above.reverse();
    case "ArrowDown":
      return below;
    case "Home":
      return above;
    case "End":
      return below.reverse();
    default:
      return [];
  }
}

function slotAfter(place: Place, { gap, depth }: Slot, key: string): Slot | undefined {
  if (key === "ArrowRight" || key === "ArrowLeft") {
    const depths = depthsAt(place, gap);
    const reached =
      key === "ArrowRight"
        ? depths.find((each) => each > depth)
        : depths.findLast((each) => each < depth);
    return reached === undefined ? undefined : { gap, depth: reached };
  }
  for (const each of gapsFor(key, gap, place.rows.length)) {
    const depths = depthsAt(place, each);
    if (depths.length > 0) return { gap: each, depth: nearest(depths, depth) };
  }
  return undefined;
}

export function treeMoveFrom(rows: readonly TreeMoveRow[], value: string): TreeMove | undefined {
  const place = placeOf(rows, value, () => true);
  return place && { value, slot: place.start, mark: null };
}

export function treeMoveAfter(
  move: TreeMove,
  key: string,
  rows: readonly TreeMoveRow[],
  allows: Allows,
): TreeMove {
  const place = placeOf(rows, move.value, allows);
  if (place === undefined) return move;
  const slot = slotAfter(place, move.slot, key);
  return slot === undefined ? move : { ...move, slot, mark: payloadAt(place, slot) };
}

export function treeMoveDrops(
  { value, slot }: TreeMove,
  rows: readonly TreeMoveRow[],
  allows: Allows,
): TreeDragDropPayload | null {
  const place = placeOf(rows, value, allows);
  if (place === undefined || sameSlot(slot, place.start)) return null;
  const payload = payloadAt(place, slot);
  return payload !== null && allows(payload) ? payload : null;
}
