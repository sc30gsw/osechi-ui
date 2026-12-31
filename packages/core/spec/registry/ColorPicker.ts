import { colorPickerSpec } from "#/spec/ColorPicker.ts";
import { colorPickerLook } from "#/spec/look/ColorPicker.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const colorPickerRows = {
  ColorPicker: { function: { written: colorPickerSpec }, look: { written: colorPickerLook } },
} as const satisfies RegistryRows;

type Own = typeof colorPickerRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
