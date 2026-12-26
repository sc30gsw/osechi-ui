import { pillLook } from "#/spec/look/Pill.ts";
import { pillSpec } from "#/spec/Pill.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const pillRows = {
  Pill: { function: { written: pillSpec }, look: { written: pillLook } },
  PillGroup: { coveredBy: "Pill" },
} as const satisfies RegistryRows;

type Own = typeof pillRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
