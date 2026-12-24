import { decadeLevelSpec } from "#/spec/DecadeLevel.ts";
import { decadeLevelLook } from "#/spec/look/DecadeLevel.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const decadeLevelRows = {
  DecadeLevel: { function: { written: decadeLevelSpec }, look: { written: decadeLevelLook } },
} as const satisfies RegistryRows;

type Own = typeof decadeLevelRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
