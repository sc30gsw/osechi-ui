import { isBlank } from "#/src/internal-filtering.ts";
import type { FilterOperator, OperatorFilterValue } from "#/src/types.ts";

type Given = Parameters<FilterOperator["filterFn"]>;

export type AddMeta = Given[3];

export type PassesRow = (row: Given[0], columnId: string, addMeta: AddMeta) => boolean;

const everyRowPasses: PassesRow = () => true;

function resolvedValue(filterFn: FilterOperator["filterFn"], value: unknown): unknown {
  return filterFn.resolveFilterValue?.(value) ?? value;
}

function isTest(given: unknown): given is PassesRow {
  return typeof given === "function";
}

function isOperatorValue(given: unknown): given is OperatorFilterValue {
  return typeof given === "object" && given !== null && "operator" in given;
}

export function rowsThatPass(operators: readonly FilterOperator[], given: unknown): PassesRow {
  if (isTest(given)) return given;
  if (!isOperatorValue(given)) return everyRowPasses;
  const operator = operators.findLast(({ value }) => value === given.operator);
  if (!operator || (!operator.valueless && isBlank(given.value))) return everyRowPasses;
  const { filterFn } = operator;
  const value = resolvedValue(filterFn, given.value);
  return (row, columnId, addMeta) => filterFn(row, columnId, value, addMeta);
}
