import { datePickerInputSpec } from "#/spec/DatePickerInput.ts";
import { datePickerInputLook } from "#/spec/look/DatePickerInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const datePickerInputRows = {
  DatePickerInput: {
    function: { written: datePickerInputSpec },
    look: { written: datePickerInputLook },
  },
} as const satisfies RegistryRows;

type Own = typeof datePickerInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
