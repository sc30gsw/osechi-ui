import { yearPickerSpec } from "#/spec/YearPicker.ts";
import { yearPickerLook } from "#/spec/look/YearPicker.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const yearPickerRows = {
  YearPicker: {
    function: { written: yearPickerSpec },
    look: { written: yearPickerLook },
  },
} as const satisfies RegistryRows;

type Own = typeof yearPickerRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
