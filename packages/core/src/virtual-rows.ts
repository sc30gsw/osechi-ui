export type DrawnRow = {
  readonly key: string;
  readonly index: number;
  readonly start: number;
  readonly size: number;
};

export type Placed =
  | { readonly kind: "row"; readonly id: string; readonly row: DrawnRow }
  | { readonly kind: "space"; readonly id: string; readonly height: number };

export function heightOf(entry: Placed): number {
  return entry.kind === "space" ? entry.height : entry.row.size;
}

function spaceAbove({ index, start }: DrawnRow): readonly Placed[] {
  if (index === 0) return [];
  const space: Placed = { kind: "space", id: "space:above", height: start };
  const evenRowsLeftOut = index % 2 === 0;
  return evenRowsLeftOut ? [space, { kind: "space", id: "space:even", height: 0 }] : [space];
}

export function placed(
  drawn: readonly DrawnRow[],
  count: number,
  height: number,
): readonly Placed[] {
  const first = drawn[0];
  const last = drawn.at(-1);
  if (first === undefined || last === undefined) return [];
  const rows = drawn.map((row): Placed => ({ kind: "row", id: `row:${row.key}`, row }));
  const below: Placed = {
    kind: "space",
    id: "space:below",
    height: height - last.start - last.size,
  };
  return [...spaceAbove(first), ...rows, ...(last.index === count - 1 ? [] : [below])];
}
