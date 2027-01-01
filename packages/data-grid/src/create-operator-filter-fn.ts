import { type PassesRow, rowsThatPass } from "#/src/internal-operator-filter.ts";
import { constructFilterFn } from "#/src/internal-table-core.ts";
import type { FilterOperator } from "#/src/types.ts";

type Given = Parameters<PassesRow>;

/**
 * Makes the `filterFn` of a column whose filter is an operator and a value, such as
 * `{ operator: "contains", value: "osa" }`. An unknown operator leaves every row, and so does an
 * empty value, unless the operator is `valueless`.
 *
 * ```ts
 * const priceFilterFn = createOperatorFilterFn([
 *   { label: "Under", value: "under", filterFn: cheaperThan },
 *   ...numberOperators,
 * ]);
 * ```
 *
 * @param operators The operators that the filter can name.
 */
export function createOperatorFilterFn(
  operators: readonly FilterOperator[],
): ReturnType<typeof constructFilterFn> {
  return constructFilterFn({
    resolveFilterValue: (given: unknown) => rowsThatPass(operators, given),
    filter: (_value: unknown, passes: PassesRow, ...[row, columnId, addMeta]: Given) =>
      passes(row, columnId, addMeta),
  });
}
