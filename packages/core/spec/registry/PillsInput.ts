import { pillsInputLook } from "#/spec/look/PillsInput.ts";
import { pillsInputSpec } from "#/spec/PillsInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const pillsInputRows = {
  PillsInput: { function: { written: pillsInputSpec }, look: { written: pillsInputLook } },
  PillsInputField: { coveredBy: "PillsInput" },
} as const satisfies RegistryRows;

type Own = typeof pillsInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
