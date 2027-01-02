export type SwipeSide = "start" | "end";

export type OpenRow = { readonly key: string; readonly side: SwipeSide };

export type SwipeAway = {
  readonly side: SwipeSide;
  readonly toTheRight: boolean;
  readonly isCovered: boolean;
};

export type Leaving = Readonly<Record<string, SwipeAway>>;

export type Rows = { readonly open: OpenRow | null; readonly leaving: Leaving };

export const nothingLeaves: Leaving = {};

export const awayOf = (rows: Rows, key: string): SwipeAway | undefined =>
  Object.hasOwn(rows.leaving, key) ? rows.leaving[key] : undefined;

export const isLeaving = (rows: Rows, key: string) => awayOf(rows, key) !== undefined;

export function leaves(rows: Rows, key: string, away: SwipeAway): Leaving {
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
