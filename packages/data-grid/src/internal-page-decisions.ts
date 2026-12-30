export function pageAfterAChange(
  page: number,
  change: { readonly pageCount: number; readonly startsAgain: boolean },
): number {
  if (change.startsAgain) return 0;
  return Math.max(0, change.pageCount > 0 ? Math.min(page, change.pageCount - 1) : page);
}
