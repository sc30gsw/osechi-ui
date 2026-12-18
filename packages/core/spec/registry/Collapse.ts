import { collapseLook } from "#/spec/look/Collapse.ts";
import { collapseSpec } from "#/spec/Collapse.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const collapseRows = {
  Collapse: { function: { written: collapseSpec }, look: { written: collapseLook } },
} as const satisfies RegistryRows;

type Own = typeof collapseRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
