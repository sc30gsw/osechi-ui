import { compareItems, type RankingInfo } from "#/src/internal-match.ts";
import { type RowData, sortFn_alphanumeric } from "#/src/internal-table-core.ts";
import type { DataGridRow } from "#/src/types.ts";

function rankOf<Data extends RowData>(
  row: DataGridRow<Data>,
  columnId: string,
): RankingInfo | undefined {
  return (row.columnFiltersMeta[columnId] as { itemRank?: RankingInfo } | undefined)?.itemRank;
}

/**
 * The `sortFn` of a column that `fuzzyFilter` filters: the closest match comes first, then the rest
 * in the order of the alphabet. A search over all columns ranks a row by the first column that
 * matches.
 *
 * ```ts
 * column.accessor("name", { filterFn: fuzzyFilter, sortFn: fuzzySort, enableSorting: true });
 * ```
 *
 * @param first One row.
 * @param second The other row.
 * @param columnId The id of the column.
 */
export function fuzzySort<Data extends RowData>(
  first: DataGridRow<Data>,
  second: DataGridRow<Data>,
  columnId: string,
): number {
  const [one, other] = [rankOf(first, columnId), rankOf(second, columnId)];
  if (!one !== !other) return one ? -1 : 1;
  return (one && other && compareItems(one, other)) || sortFn_alphanumeric(first, second, columnId);
}
