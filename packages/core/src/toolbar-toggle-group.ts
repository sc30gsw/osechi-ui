import { createAskedValue } from "#/src/asked-value.ts";
import { valuesAfter } from "#/src/group-values-states.ts";
import { type Held, listOf } from "#/src/held-list.ts";
import { createShownValue } from "#/src/shown-value.ts";

type ToggleGroupState = {
  readonly value?: Held<string>;
  readonly defaultValue?: Held<string>;
} & (
  | { readonly type: "single"; readonly onChange?: (value: string | null) => void }
  | { readonly type: "multiple"; readonly onChange?: (value: string[]) => void }
);

export type ToggleGroupValues = {
  readonly has: (value: string) => boolean;
  readonly press: (value: string) => void;
};

const anyNumber = { readOnly: false, maxSelectedValues: undefined };

export function createToggleGroupValues(props: ToggleGroupState): ToggleGroupValues {
  const [values, setValues] = createShownValue<readonly string[]>({
    value: () => listOf(props.value),
    defaultValue: () => listOf(props.defaultValue),
    finalValue: [],
    onChange: (next) => {
      if (props.type === "multiple") props.onChange?.([...next]);
      else props.onChange?.(next[0] ?? null);
    },
  });
  const asked = createAskedValue(values, setValues);
  const isMultiple = () => props.type === "multiple";
  return {
    has: (value) => (isMultiple() ? values().includes(value) : values()[0] === value),
    press: (value) => {
      const now = asked.now();
      if (isMultiple()) asked.ask(valuesAfter(now, value, anyNumber));
      else asked.ask(now[0] === value ? [] : [value]);
    },
  };
}
