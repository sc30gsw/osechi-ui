export type FitSizes = {
  readonly available: number;
  readonly gap: number;
  readonly items: readonly number[];
  readonly overflow: number | undefined;
};

export type FitRules = {
  readonly collapseFrom: "start" | "end";
  readonly maxRows: number;
  readonly total: number;
};

const tolerance = 0.01;

export const wholeItems = (count: number | undefined) => Math.max(0, Math.floor(count ?? 0) || 0);

export function rowsOf(widths: readonly number[], available: number, gap: number): number {
  let rows = 0;
  let used = Number.POSITIVE_INFINITY;
  for (const width of widths) {
    if (width > available + tolerance) return Number.POSITIVE_INFINITY;
    const together = used + gap + width;
    const starts = together > available + tolerance;
    rows += starts ? 1 : 0;
    used = starts ? width : together;
  }
  return rows;
}

export function fittingCount(sizes: FitSizes, { collapseFrom, maxRows, total }: FitRules): number {
  const { available, gap, items, overflow } = sizes;
  const fromStart = collapseFrom === "start";
  const fits = (count: number) => {
    const kept = fromStart ? items.slice(items.length - count) : items.slice(0, count);
    const indicator = count < total && overflow !== undefined ? [overflow] : [];
    const row = fromStart ? [...indicator, ...kept] : [...kept, ...indicator];
    return rowsOf(row, available, gap) <= maxRows;
  };
  let count = maxRows < 1 ? 0 : items.length;
  while (count > 0 && !fits(count)) count -= 1;
  return count;
}

export function sameWidth(one = -1, other = -1): boolean {
  return Math.abs(one - other) <= tolerance;
}

export function sameSizes(one: FitSizes, other: FitSizes): boolean {
  return (
    sameWidth(one.available, other.available) &&
    sameWidth(one.gap, other.gap) &&
    sameWidth(one.overflow, other.overflow) &&
    one.items.length === other.items.length &&
    one.items.every((width, index) => sameWidth(width, other.items[index]))
  );
}
