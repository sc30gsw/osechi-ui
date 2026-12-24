import { createMatchesSpec } from "#/spec/createMatches.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const createMatchesRows = {
  createMatches: { function: { written: createMatchesSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof createMatchesRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
