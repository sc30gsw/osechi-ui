import { numberOperators } from "#/src/constants.ts";
import { type AddMeta, type PassesRow, rowsThatPass } from "#/src/internal-operator-filter.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridRow, OperatorFilterValue } from "#/src/types.ts";

/**
 * The `filterFn` of a column of numbers whose filter is one of `numberOperators` and a value.
 *
 * ```ts
 * column.accessor("stock", { filterFn: numberFilterFn });
 * ```
 *
 * @param row The row.
 * @param columnId The id of the column.
 * @param filter The operator and the value, or the test that `resolveFilterValue` makes of them once for every row.
 * @param addMeta Receives what the operator tells of the match.
 */
export function numberFilterFn<Data extends RowData>(
  row: DataGridRow<Data>,
  columnId: string,
  filter: OperatorFilterValue | PassesRow,
  addMeta?: AddMeta,
): boolean {
  return rowsThatPass(numberOperators, filter)(row as never, columnId, addMeta);
}

numberFilterFn.resolveFilterValue = (given: unknown): PassesRow =>
  rowsThatPass(numberOperators, given);
