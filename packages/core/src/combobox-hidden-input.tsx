import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import { defaultsOf, withDefaults } from "#/src/parts.ts";

/** @public */
export type ComboboxHiddenInputProps = Omit<ComponentProps<"input">, "value" | "type"> & {
  /** The value a form submits, or a list of values. `null` submits an empty text. */
  value: ComboboxOptionValue | readonly ComboboxOptionValue[] | null;
  /** The text between the values of a list. */
  valuesDivider?: string;
};

function submittedText(value: ComboboxHiddenInputProps["value"], divider: string): string {
  if (value === null || value === undefined) return "";
  return typeof value === "object" ? value.join(divider) : String(value);
}

const defaults = defaultsOf<ComboboxHiddenInputProps>()({ valuesDivider: "," });

/** @public */
export function ComboboxHiddenInput(rawProps: ComboboxHiddenInputProps) {
  const props = withDefaults(defaults, rawProps);
  return (
    <input
      {...omit(props, "value", "valuesDivider")}
      type="hidden"
      value={submittedText(props.value, props.valuesDivider)}
    />
  );
}
