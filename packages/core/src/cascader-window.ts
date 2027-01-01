export type ColumnWindow = {
  readonly start: number;
  readonly end: number;
  readonly after: number;
};

export function columnWindow(total: number, most: number, back: number): ColumnWindow {
  const shown = most > 0 ? most : total;
  const latestStart = Math.max(0, total - shown);
  const start = Math.max(0, latestStart - Math.max(0, back));
  const end = Math.min(total, start + shown);
  return { start, end, after: total - end };
}
