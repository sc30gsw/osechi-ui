import { numberOperators } from "#/src/constants.ts";
import { type AddMeta, type PassesRow, rowsThatPass } from "#/src/internal-operator-filter.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridRow } from "#/src/types.ts";

/**
 * The `filterFn` of a column of numbers whose filter is one of `numberOperators` and a value.
 *
 * ```ts
 * column.accessor("stock", { filterFn: numberFilterFn });
 * ```
 *
 * @param row The row.
 * @param columnId The id of the column.
 * @param passes The test that `numberFilterFn.resolveFilterValue` makes of the operator and the value.
 * @param addMeta Receives what the operator tells of the match.
 */
export function numberFilterFn<Data extends RowData>(
  row: DataGridRow<Data>,
  columnId: string,
  passes: PassesRow,
  addMeta?: AddMeta,
): boolean {
  return passes(row as never, columnId, addMeta);
}

numberFilterFn.resolveFilterValue = (given: unknown): PassesRow =>
  rowsThatPass(numberOperators, given);
