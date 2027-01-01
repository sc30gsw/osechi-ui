import { colorInputLook } from "#/spec/look/ColorInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { colorInputSpec } from "#/spec/ColorInput.ts";

export const colorInputRows = {
  ColorInput: { function: { written: colorInputSpec }, look: { written: colorInputLook } },
} as const satisfies RegistryRows;

type Own = typeof colorInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
