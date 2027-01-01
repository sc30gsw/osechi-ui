import { numberInputLook } from "#/spec/look/NumberInput.ts";
import { numberInputSpec } from "#/spec/NumberInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const numberInputRows = {
  NumberInput: { function: { written: numberInputSpec }, look: { written: numberInputLook } },
} as const satisfies RegistryRows;

type Own = typeof numberInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
