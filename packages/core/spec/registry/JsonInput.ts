import { jsonInputLook } from "#/spec/look/JsonInput.ts";
import { jsonInputSpec } from "#/spec/JsonInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const jsonInputRows = {
  JsonInput: { function: { written: jsonInputSpec }, look: { written: jsonInputLook } },
} as const satisfies RegistryRows;

type Own = typeof jsonInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
