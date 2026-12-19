import { gridSpec } from "#/spec/Grid.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const gridRows = {
  Grid: { function: { written: gridSpec }, look: "draws none" },
  GridCol: { coveredBy: "Grid" },
} as const satisfies RegistryRows;

type Own = typeof gridRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
