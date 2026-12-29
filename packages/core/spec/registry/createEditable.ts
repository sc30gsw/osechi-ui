import { createEditableSpec } from "#/spec/createEditable.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const createEditableRows = {
  createEditable: { function: { written: createEditableSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof createEditableRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
