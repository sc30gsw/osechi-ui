import { levelsGroupSpec } from "#/spec/LevelsGroup.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const levelsGroupRows = {
  LevelsGroup: { function: { written: levelsGroupSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof levelsGroupRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
