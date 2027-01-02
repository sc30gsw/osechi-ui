export type SwipeSide = "start" | "end";

export type OpenRow = { readonly key: string; readonly side: SwipeSide };

type Away = {
  readonly side: SwipeSide;
  readonly toTheRight: boolean;
  readonly isFull: boolean;
};

export type Leaving = Readonly<Record<string, Away>>;

export type Rows = { readonly open: OpenRow | null; readonly leaving: Leaving };

export const nothingLeaves: Leaving = {};

export const awayOf = (rows: Rows, key: string): Away | undefined =>
  Object.hasOwn(rows.leaving, key) ? rows.leaving[key] : undefined;

export const isLeaving = (rows: Rows, key: string) => awayOf(rows, key) !== undefined;

export function leaves(rows: Rows, key: string, away: Away): Leaving {
  return { ...rows.leaving, [key]: away };
}

export function returns(rows: Rows, key: string): Leaving {
  const { [key]: _, ...others } = rows.leaving;
  return others;
}

export function opensAt(rows: Rows, asked: OpenRow | null): OpenRow | null {
  return asked !== null && isLeaving(rows, asked.key) ? null : asked;
}

export const onlyCloses = (rows: Rows, key: string) => rows.open?.key === key;

export function focusAfter<Row>(rows: readonly Row[], gone: Row): readonly Row[] {
  const at = rows.indexOf(gone);
  return [...rows.slice(at + 1), ...rows.slice(0, at).toReversed()];
}
