import { stringOperators } from "#/src/constants.ts";
import { type AddMeta, type PassesRow, rowsThatPass } from "#/src/internal-operator-filter.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridRow, OperatorFilterValue } from "#/src/types.ts";

/**
 * The `filterFn` of a column of texts whose filter is one of `stringOperators` and a value.
 *
 * ```ts
 * column.accessor("name", { filterFn: textFilterFn });
 * ```
 *
 * @param row The row.
 * @param columnId The id of the column.
 * @param filter The operator and the value, or the test that `resolveFilterValue` makes of them once for every row.
 * @param addMeta Receives what the operator tells of the match.
 */
export function textFilterFn<Data extends RowData>(
  row: DataGridRow<Data>,
  columnId: string,
  filter: OperatorFilterValue | PassesRow,
  addMeta?: AddMeta,
): boolean {
  return rowsThatPass(stringOperators, filter)(row as never, columnId, addMeta);
}

textFilterFn.resolveFilterValue = (given: unknown): PassesRow =>
  rowsThatPass(stringOperators, given);
