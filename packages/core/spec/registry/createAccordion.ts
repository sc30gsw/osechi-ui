import { createAccordionSpec } from "#/spec/createAccordion.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const createAccordionRows = {
  createAccordion: { function: { written: createAccordionSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof createAccordionRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
