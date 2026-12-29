import { createVirtualRowsSpec } from "#/spec/createVirtualRows.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const createVirtualRowsRows = {
  createVirtualRows: { function: { written: createVirtualRowsSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof createVirtualRowsRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
