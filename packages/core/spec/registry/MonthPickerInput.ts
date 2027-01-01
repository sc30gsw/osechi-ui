import { monthPickerInputSpec } from "#/spec/MonthPickerInput.ts";
import { monthPickerInputLook } from "#/spec/look/MonthPickerInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const monthPickerInputRows = {
  MonthPickerInput: {
    function: { written: monthPickerInputSpec },
    look: { written: monthPickerInputLook },
  },
} as const satisfies RegistryRows;

type Own = typeof monthPickerInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
