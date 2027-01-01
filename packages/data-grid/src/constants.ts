import {
  filterFn_empty,
  filterFn_endsWith,
  filterFn_equalsString,
  filterFn_greaterThan,
  filterFn_greaterThanOrEqualTo,
  filterFn_includesString,
  filterFn_lessThan,
  filterFn_lessThanOrEqualTo,
  filterFn_notEmpty,
  filterFn_startsWith,
  filterFn_weakEquals,
} from "#/src/internal-table-core.ts";
import type { FilterOperator } from "#/src/types.ts";

/** The operators of a filter over text: contains, equals, starts with, ends with, is empty and is not empty. */
export const stringOperators = [
  { label: "Contains", value: "contains", filterFn: filterFn_includesString },
  { label: "Equals", value: "equals", filterFn: filterFn_equalsString },
  { label: "Starts with", value: "startsWith", filterFn: filterFn_startsWith },
  { label: "Ends with", value: "endsWith", filterFn: filterFn_endsWith },
  { label: "Is empty", value: "isEmpty", filterFn: filterFn_empty, valueless: true },
  { label: "Is not empty", value: "isNotEmpty", filterFn: filterFn_notEmpty, valueless: true },
] as const satisfies readonly FilterOperator[];

/** The operators of a filter over numbers. */
export const numberOperators = [
  { label: "=", value: "eq", filterFn: filterFn_weakEquals },
  {
    label: "≠",
    value: "neq",
    filterFn: (...given) => !filterFn_weakEquals(...given),
  },
  { label: ">", value: "gt", filterFn: filterFn_greaterThan },
  { label: "<", value: "lt", filterFn: filterFn_lessThan },
  { label: "≥", value: "gte", filterFn: filterFn_greaterThanOrEqualTo },
  { label: "≤", value: "lte", filterFn: filterFn_lessThanOrEqualTo },
] as const satisfies readonly FilterOperator[];

/** The operators of a filter over `true` and `false`. */
export const booleanOperators = [
  {
    label: "Is true",
    value: "isTrue",
    filterFn: (row, columnId) => row.getValue(columnId) === true,
    valueless: true,
  },
  {
    label: "Is false",
    value: "isFalse",
    filterFn: (row, columnId) => row.getValue(columnId) === false,
    valueless: true,
  },
] as const satisfies readonly FilterOperator[];
