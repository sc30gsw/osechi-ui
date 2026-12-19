import { simpleGridSpec } from "#/spec/SimpleGrid.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const simpleGridRows = {
  SimpleGrid: { function: { written: simpleGridSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof simpleGridRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
