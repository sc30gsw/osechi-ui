type PageCounts = {
  readonly manualPagination?: boolean | undefined;
  readonly pageCount?: number | undefined;
  readonly rowCount?: number | undefined;
};

export function hasUnknownPageCount({
  manualPagination,
  pageCount,
  rowCount,
}: PageCounts): boolean {
  return (
    manualPagination === true &&
    rowCount === undefined &&
    (pageCount === undefined || pageCount < 0)
  );
}

/** The page to show once the rows or their number changed: the first, or the last one there is when the page has gone. */
export function pageAfterAChange(
  page: number,
  { pageCount, startsAgain }: { readonly pageCount: number; readonly startsAgain: boolean },
): number {
  if (startsAgain) return 0;
  return pageCount > 0 ? Math.min(page, pageCount - 1) : page;
}
