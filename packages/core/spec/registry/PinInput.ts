import { pinInputLook } from "#/spec/look/PinInput.ts";
import { pinInputSpec } from "#/spec/PinInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const pinInputRows = {
  PinInput: { function: { written: pinInputSpec }, look: { written: pinInputLook } },
} as const satisfies RegistryRows;

type Own = typeof pinInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
