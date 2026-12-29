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

export function sameSizes(one: FitSizes, other: FitSizes): boolean {
  const same = (a = -1, b = -1) => Math.abs(a - b) <= tolerance;
  return (
    same(one.available, other.available) &&
    same(one.gap, other.gap) &&
    same(one.overflow, other.overflow) &&
    one.items.length === other.items.length &&
    one.items.every((width, index) => same(width, other.items[index]))
  );
}
