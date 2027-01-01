import { rankItem, type RankingInfo } from "#/src/internal-match.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridRow } from "#/src/types.ts";

/**
 * Passes a value that looks like the text, also with letters left out. Give it as `globalFilterFn`,
 * or as the `filterFn` of a column, and sort by `fuzzySort` to put the closest first.
 *
 * ```ts
 * column.accessor("name", { filterFn: fuzzyFilter, sortFn: fuzzySort, enableSorting: true });
 * ```
 *
 * @param row The row.
 * @param columnId The id of the column.
 * @param text The text to look for.
 * @param addMeta Receives how close the value is, which `fuzzySort` reads.
 */
export function fuzzyFilter<Data extends RowData>(
  row: DataGridRow<Data>,
  columnId: string,
  text: string,
  addMeta?: (meta: { itemRank: RankingInfo }) => void,
): boolean {
  const itemRank = rankItem(row.getValue(columnId) ?? "", text);
  addMeta?.({ itemRank });
  return itemRank.passed;
}
