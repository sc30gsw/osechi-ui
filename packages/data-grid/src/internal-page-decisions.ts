export function pageAfterAChange(
  page: number,
  { pageCount, startsAgain }: { readonly pageCount: number; readonly startsAgain: boolean },
): number {
  if (startsAgain) return 0;
  return Math.max(0, pageCount > 0 ? Math.min(page, pageCount - 1) : page);
}
