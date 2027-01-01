import { createUniqueId } from "solid-js";
import type { ChipValue } from "#/src/chip-types.ts";
import { createGroupValues } from "#/src/group-values.ts";
import { isList, listOf } from "#/src/held-list.ts";
import { createShownValue } from "#/src/shown-value.ts";

type ChipGroupState = {
  readonly multiple?: boolean;
  readonly name?: string;
  readonly value?: readonly ChipValue[] | ChipValue | null;
  readonly defaultValue?: readonly ChipValue[] | ChipValue | null;
  readonly onChange?: (value: ChipValue[] | ChipValue) => void;
};

type Held = ChipGroupState["value"];

const oneOf = (held: Held) => (isList(held) ? null : held);

export function createChipGroup(props: ChipGroupState) {
  const generatedName = createUniqueId();
  const multiple = () => props.multiple === true;
  const several = createGroupValues<ChipValue>({
    get value() {
      return listOf(props.value);
    },
    get defaultValue() {
      return listOf(props.defaultValue);
    },
    onChange: (next) => props.onChange?.(next),
  });
  const [one, setOne] = createShownValue<ChipValue | null>({
    value: () => oneOf(props.value),
    defaultValue: () => oneOf(props.defaultValue),
    finalValue: null,
    onChange: (next) => {
      if (next !== null) props.onChange?.(next);
    },
  });
  return {
    has: (value: unknown) => (multiple() ? several.has(value) : one() === value),
    multiple,
    name: () => (multiple() ? undefined : (props.name ?? generatedName)),
    press: (value: ChipValue) => (multiple() ? several.press(value) : setOne(value)),
  };
}
