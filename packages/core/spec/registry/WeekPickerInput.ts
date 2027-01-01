import { weekPickerInputSpec } from "#/spec/WeekPickerInput.ts";
import { weekPickerInputLook } from "#/spec/look/WeekPickerInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const weekPickerInputRows = {
  WeekPickerInput: {
    function: { written: weekPickerInputSpec },
    look: { written: weekPickerInputLook },
  },
} as const satisfies RegistryRows;

type Own = typeof weekPickerInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
