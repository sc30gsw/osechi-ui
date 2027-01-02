import { spoilerLook } from "#/spec/look/Spoiler.ts";
import { spoilerSpec } from "#/spec/Spoiler.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const spoilerRows = {
  Spoiler: { function: { written: spoilerSpec }, look: { written: spoilerLook } },
} as const satisfies RegistryRows;

type Own = typeof spoilerRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
