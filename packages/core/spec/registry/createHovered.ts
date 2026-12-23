import { createHoveredSpec } from "#/spec/createHovered.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const createHoveredRows = {
  createHovered: { function: { written: createHoveredSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof createHoveredRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
