import { yearsListSpec } from "#/spec/YearsList.ts";
import { yearsListLook } from "#/spec/look/YearsList.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const yearsListRows = {
  YearsList: { function: { written: yearsListSpec }, look: { written: yearsListLook } },
} as const satisfies RegistryRows;

type Own = typeof yearsListRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
