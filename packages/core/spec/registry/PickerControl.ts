import { pickerControlSpec } from "#/spec/PickerControl.ts";
import { pickerControlLook } from "#/spec/look/PickerControl.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const pickerControlRows = {
  PickerControl: { function: { written: pickerControlSpec }, look: { written: pickerControlLook } },
} as const satisfies RegistryRows;

type Own = typeof pickerControlRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
