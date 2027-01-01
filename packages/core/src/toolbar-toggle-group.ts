import { createAskedValue } from "#/src/asked-value.ts";
import { createGroupValues } from "#/src/group-values.ts";
import { createShownValue } from "#/src/shown-value.ts";

type Held = string | readonly string[] | null | undefined;

type ToggleGroupState = {
  readonly type: "single" | "multiple";
  readonly value?: Held;
  readonly defaultValue?: Held;
  readonly onChange?: (value: never) => void;
};

export type ToggleGroupValues = {
  readonly has: (value: string) => boolean;
  readonly press: (value: string) => void;
};

const isSeveral = (held: Held): held is readonly string[] => Array.isArray(held);

function oneOf(held: Held): string | null | undefined {
  return isSeveral(held) ? (held[0] ?? null) : held;
}

function severalOf(held: Held): readonly string[] | undefined {
  if (held === undefined || isSeveral(held)) return held;
  return held === null ? [] : [held];
}

export function createToggleGroupValues(props: ToggleGroupState): ToggleGroupValues {
  const tell = (next: string | string[] | null) => props.onChange?.(next as never);
  const several = createGroupValues<string>({
    get value() {
      return severalOf(props.value);
    },
    get defaultValue() {
      return severalOf(props.defaultValue);
    },
    onChange: tell,
  });
  const [one, setOne] = createShownValue<string | null>({
    value: () => oneOf(props.value),
    defaultValue: () => oneOf(props.defaultValue),
    finalValue: null,
    onChange: tell,
  });
  const asked = createAskedValue(one, setOne);
  const isMultiple = () => props.type === "multiple";
  return {
    has: (value) => (isMultiple() ? several.has(value) : one() === value),
    press: (value) => {
      if (isMultiple()) several.press(value);
      else asked.ask(asked.now() === value ? null : value);
    },
  };
}
