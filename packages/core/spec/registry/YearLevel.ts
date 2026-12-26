import { yearLevelSpec } from "#/spec/YearLevel.ts";
import { yearLevelLook } from "#/spec/look/YearLevel.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const yearLevelRows = {
  YearLevel: { function: { written: yearLevelSpec }, look: { written: yearLevelLook } },
} as const satisfies RegistryRows;

type Own = typeof yearLevelRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
