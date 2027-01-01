import { yearPickerInputSpec } from "#/spec/YearPickerInput.ts";
import { yearPickerInputLook } from "#/spec/look/YearPickerInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const yearPickerInputRows = {
  YearPickerInput: {
    function: { written: yearPickerInputSpec },
    look: { written: yearPickerInputLook },
  },
} as const satisfies RegistryRows;

type Own = typeof yearPickerInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
