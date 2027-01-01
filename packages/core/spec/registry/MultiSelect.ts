import { multiSelectLook } from "#/spec/look/MultiSelect.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { multiSelectSpec } from "#/spec/MultiSelect.ts";

export const multiSelectRows = {
  MultiSelect: { function: { written: multiSelectSpec }, look: { written: multiSelectLook } },
} as const satisfies RegistryRows;

type Own = typeof multiSelectRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
