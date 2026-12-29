import { timePickerSpec } from "#/spec/TimePicker.ts";
import { timePickerLook } from "#/spec/look/TimePicker.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const timePickerRows = {
  TimePicker: { function: { written: timePickerSpec }, look: { written: timePickerLook } },
} as const satisfies RegistryRows;

type Own = typeof timePickerRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
