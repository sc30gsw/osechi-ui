import { quarterLevelSpec } from "#/spec/QuarterLevel.ts";
import { quarterLevelLook } from "#/spec/look/QuarterLevel.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const quarterLevelRows = {
  QuarterLevel: { function: { written: quarterLevelSpec }, look: { written: quarterLevelLook } },
} as const satisfies RegistryRows;

type Own = typeof quarterLevelRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
