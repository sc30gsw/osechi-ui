import { monthsListSpec } from "#/spec/MonthsList.ts";
import { monthsListLook } from "#/spec/look/MonthsList.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const monthsListRows = {
  MonthsList: { function: { written: monthsListSpec }, look: { written: monthsListLook } },
} as const satisfies RegistryRows;

type Own = typeof monthsListRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
