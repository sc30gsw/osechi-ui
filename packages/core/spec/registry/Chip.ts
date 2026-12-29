import { chipLook } from "#/spec/look/Chip.ts";
import { chipSpec } from "#/spec/Chip.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const chipRows = {
  Chip: { function: { written: chipSpec }, look: { written: chipLook } },
  ChipGroup: { coveredBy: "Chip" },
} as const satisfies RegistryRows;

type Own = typeof chipRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
