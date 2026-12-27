import { weekdaysRowSpec } from "#/spec/WeekdaysRow.ts";
import { weekdaysRowLook } from "#/spec/look/WeekdaysRow.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const weekdaysRowRows = {
  WeekdaysRow: { function: { written: weekdaysRowSpec }, look: { written: weekdaysRowLook } },
} as const satisfies RegistryRows;

type Own = typeof weekdaysRowRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
