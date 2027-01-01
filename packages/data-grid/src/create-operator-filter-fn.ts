import { type PassesRow, rowsThatPass } from "#/src/internal-operator-filter.ts";
import { constructFilterFn } from "#/src/internal-table-core.ts";
import type { FilterOperator } from "#/src/types.ts";

type Given = Parameters<PassesRow>;

/**
 * Makes the `filterFn` of a column whose filter is an operator and a value, such as
 * `{ operator: "contains", value: "osa" }`. An unknown operator leaves every row, and so does an
 * empty value, unless the operator is `valueless`. Of two operators with the same `value`, the last
 * one counts, so that one of your own can take the place of a built-in one.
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
    filter: (_value: unknown, given: unknown, ...[row, columnId, addMeta]: Given) =>
      rowsThatPass(operators, given)(row, columnId, addMeta),
  });
}
