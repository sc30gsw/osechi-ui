import { createUncontrolled } from "@osechi/primitives";
import { untrack } from "solid-js";
import { createAskedValue } from "#/src/asked-value.ts";
import { type GroupRules, isLocked, valuesAfter } from "#/src/group-values-states.ts";

type GroupValuesProps<Value> = {
  readonly value?: readonly Value[] | null;
  readonly defaultValue?: readonly Value[] | null;
  readonly onChange?: (value: Value[]) => void;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly maxSelectedValues?: number;
};

export function createGroupValues<Value>(props: GroupValuesProps<Value>) {
  const [values, setValues] = createUncontrolled<readonly Value[]>({
    value: () => props.value ?? undefined,
    defaultValue: () => props.defaultValue ?? undefined,
    finalValue: [],
    onChange: (next) => props.onChange?.([...next]),
  });
  const asked = createAskedValue(values);
  const rules = (): GroupRules => ({
    disabled: props.disabled === true,
    readOnly: props.readOnly === true,
    maxSelectedValues: props.maxSelectedValues,
  });
  return {
    values,
    has: (value: unknown) => values().some((each) => each === value),
    locks: (value: unknown) => isLocked<unknown>(values(), value, rules()),
    press: (value: Value) =>
      untrack(() => {
        const now = asked.now();
        const next = valuesAfter(now, value, rules());
        if (next === now) return;
        asked.ask(next);
        setValues(next);
      }),
  };
}
