import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";
import { inputFieldKeys, inputWrapperKeys } from "#/src/input-field-props.ts";
import { handledKeys } from "#/src/part-props.ts";
import type { PillsInputProps } from "#/src/PillsInput.tsx";
import type { PillsInputFieldProps } from "#/src/PillsInputField.tsx";

const boxKeys: ReadonlySet<PropertyKey> = new Set([
  ...handledKeys,
  ...inputFieldKeys,
  ...inputWrapperKeys,
  "dir",
  "onClick",
]);

export function boxAndField(root: object) {
  return {
    box: omit(root as Record<string, unknown>, (key) => !boxKeys.has(key)) as PillsInputProps,
    field: omit(root as Record<string, unknown>, (key) => boxKeys.has(key)) as Omit<
      ComponentProps<"input">,
      keyof PillsInputProps
    > &
      PillsInputFieldProps,
  };
}
