import { isBlank } from "#/src/internal-filtering.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridRow } from "#/src/types.ts";

function itemsOf(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [value];
}

function isResolved(given: unknown): given is ReadonlySet<string> {
  return Object.prototype.toString.call(given) === "[object Set]";
}

function chosenOf(given: unknown): ReadonlySet<string> {
  if (isResolved(given)) return given;
  return new Set(
    itemsOf(given)
      .filter((value) => !isBlank(value))
      .map(String),
  );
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
 * @param filter The value or the values, or the set that `resolveFilterValue` makes of them once for every row.
 */
export function selectFilterFn<Data extends RowData>(
  row: DataGridRow<Data>,
  columnId: string,
  filter: unknown,
): boolean {
  const chosen = chosenOf(filter);
  return (
    chosen.size === 0 || itemsOf(row.getValue(columnId)).some((item) => chosen.has(String(item)))
  );
}

selectFilterFn.resolveFilterValue = chosenOf;
