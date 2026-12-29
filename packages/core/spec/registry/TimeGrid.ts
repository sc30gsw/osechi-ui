import { timeGridLook } from "#/spec/look/TimeGrid.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { timeGridSpec } from "#/spec/TimeGrid.ts";

export const timeGridRows = {
  TimeGrid: { function: { written: timeGridSpec }, look: { written: timeGridLook } },
} as const satisfies RegistryRows;

type Own = typeof timeGridRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
