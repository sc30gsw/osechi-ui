import { isBlank } from "#/src/internal-filtering.ts";
import type { FilterOperator, OperatorFilterValue } from "#/src/types.ts";

type Given = Parameters<FilterOperator["filterFn"]>;

export type AddMeta = Given[3];

export type PassesRow = (row: Given[0], columnId: string, addMeta: AddMeta) => boolean;

const everyRowPasses: PassesRow = () => true;

function isOperatorValue(given: unknown): given is OperatorFilterValue {
  return typeof given === "object" && given !== null && "operator" in given;
}

export function rowsThatPass(operators: readonly FilterOperator[], given: unknown): PassesRow {
  if (!isOperatorValue(given)) return everyRowPasses;
  const operator = operators.find(({ value }) => value === given.operator);
  if (!operator || (!operator.valueless && isBlank(given.value))) return everyRowPasses;
  const { filterFn } = operator;
  const value = filterFn.resolveFilterValue?.(given.value) ?? given.value;
  return (row, columnId, addMeta) => filterFn(row, columnId, value, addMeta);
}
