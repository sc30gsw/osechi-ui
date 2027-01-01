import { stringOperators } from "#/src/constants.ts";
import { type AddMeta, type PassesRow, rowsThatPass } from "#/src/internal-operator-filter.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridRow } from "#/src/types.ts";

/**
 * The `filterFn` of a column of texts whose filter is one of `stringOperators` and a value.
 *
 * ```ts
 * column.accessor("name", { filterFn: textFilterFn });
 * ```
 *
 * @param row The row.
 * @param columnId The id of the column.
 * @param passes The test that `textFilterFn.resolveFilterValue` makes of the operator and the value.
 * @param addMeta Receives what the operator tells of the match.
 */
export function textFilterFn<Data extends RowData>(
  row: DataGridRow<Data>,
  columnId: string,
  passes: PassesRow,
  addMeta?: AddMeta,
): boolean {
  return passes(row as never, columnId, addMeta);
}

textFilterFn.resolveFilterValue = (given: unknown): PassesRow =>
  rowsThatPass(stringOperators, given);
