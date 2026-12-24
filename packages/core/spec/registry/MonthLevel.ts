import { monthLevelSpec } from "#/spec/MonthLevel.ts";
import { monthLevelLook } from "#/spec/look/MonthLevel.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const monthLevelRows = {
  MonthLevel: { function: { written: monthLevelSpec }, look: { written: monthLevelLook } },
} as const satisfies RegistryRows;

type Own = typeof monthLevelRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
