import { monthPickerSpec } from "#/spec/MonthPicker.ts";
import { monthPickerLook } from "#/spec/look/MonthPicker.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const monthPickerRows = {
  MonthPicker: {
    function: { written: monthPickerSpec },
    look: { written: monthPickerLook },
  },
} as const satisfies RegistryRows;

type Own = typeof monthPickerRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
