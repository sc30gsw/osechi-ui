import { createPinInputSpec } from "#/spec/createPinInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const createPinInputRows = {
  createPinInput: { function: { written: createPinInputSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof createPinInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
