import { createMemo, createSignal } from "solid-js";
import { createDataGridColumnFilter } from "#/src/create-data-grid-column-filter.ts";
import { isBlank } from "#/src/internal-filtering.ts";
import type { FilterOperator, OperatorFilterValue } from "#/src/types.ts";

export type HeldOperator = Omit<FilterOperator, "filterFn">;

type OperatorChoiceOptions = {
  readonly column: string;
  readonly operators: readonly FilterOperator[];
  readonly defaultOperator?: string | undefined;
};

export function createOperatorChoice(options: OperatorChoiceOptions) {
  const filter = createDataGridColumnFilter<OperatorFilterValue>(() => options.column);
  const [picked, setPicked] = createSignal<{
    readonly column: string;
    readonly operator: string | undefined;
  }>();
  const pick = (id: string | undefined) => setPicked({ column: options.column, operator: id });
  const operatorOf = (id: string | undefined) =>
    options.operators.find(({ value }) => value === id);
  const operator = createMemo<HeldOperator | undefined>(() => {
    const held = filter.value?.operator;
    if (held !== undefined) return operatorOf(held) ?? { label: held, value: held };
    const isTyped = (each: FilterOperator | undefined) => each !== undefined && !each.valueless;
    return [
      operatorOf(picked()?.column === options.column ? picked()?.operator : undefined),
      operatorOf(options.defaultOperator),
      ...options.operators,
    ].find(isTyped);
  });
  const filterBy = (by: HeldOperator | undefined, value: unknown) => {
    if (by === undefined || (!by.valueless && isBlank(value))) filter.clear();
    else filter.setValue({ operator: by.value, value: by.valueless ? undefined : value });
  };
  return {
    filter,
    get operator() {
      return operator();
    },
    get typedOperator() {
      const shown = operator();
      return shown?.valueless ? undefined : shown;
    },
    get value() {
      return filter.value?.value;
    },
    get active() {
      return filter.active && (operator()?.valueless === true || !isBlank(filter.value?.value));
    },
    setValue: (value: unknown) => {
      pick(operator()?.value);
      filterBy(operator(), value);
    },
    setOperator: (id: string) => {
      pick(id);
      filterBy(operatorOf(id), filter.value?.value);
    },
  };
}

export type OperatorChoice = ReturnType<typeof createOperatorChoice>;
