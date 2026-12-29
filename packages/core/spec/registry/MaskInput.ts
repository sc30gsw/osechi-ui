import { maskInputLook } from "#/spec/look/MaskInput.ts";
import { maskInputSpec } from "#/spec/MaskInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const maskInputRows = {
  MaskInput: { function: { written: maskInputSpec }, look: { written: maskInputLook } },
} as const satisfies RegistryRows;

type Own = typeof maskInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
