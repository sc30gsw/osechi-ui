import { timeInputSpec } from "#/spec/TimeInput.ts";
import { timeInputLook } from "#/spec/look/TimeInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const timeInputRows = {
  TimeInput: { function: { written: timeInputSpec }, look: { written: timeInputLook } },
} as const satisfies RegistryRows;

type Own = typeof timeInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
