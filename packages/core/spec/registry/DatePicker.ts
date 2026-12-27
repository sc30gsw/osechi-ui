import { datePickerSpec } from "#/spec/DatePicker.ts";
import { datePickerLook } from "#/spec/look/DatePicker.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const datePickerRows = {
  DatePicker: {
    function: { written: datePickerSpec },
    look: { written: datePickerLook },
  },
} as const satisfies RegistryRows;

type Own = typeof datePickerRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
