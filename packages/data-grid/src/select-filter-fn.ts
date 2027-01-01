import { isBlank } from "#/src/internal-filtering.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridRow } from "#/src/types.ts";

function itemsOf(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [value];
}

/**
 * The `filterFn` of a column whose filter is one value or a list of values. A row passes when its
 * value, or an item of it, is one of them. No value leaves every row.
 *
 * ```ts
 * column.accessor("city", { filterFn: selectFilterFn });
 * ```
 *
 * @param row The row.
 * @param columnId The id of the column.
 * @param chosen The values, as `selectFilterFn.resolveFilterValue` makes them from the filter.
 */
export function selectFilterFn<Data extends RowData>(
  row: DataGridRow<Data>,
  columnId: string,
  chosen: ReadonlySet<string>,
): boolean {
  return (
    chosen.size === 0 || itemsOf(row.getValue(columnId)).some((item) => chosen.has(String(item)))
  );
}

selectFilterFn.resolveFilterValue = (given: unknown): ReadonlySet<string> =>
  new Set(
    itemsOf(given)
      .filter((value) => !isBlank(value))
      .map(String),
  );
