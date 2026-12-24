import { fieldsetSpec } from "#/spec/Fieldset.ts";
import { fieldsetLook } from "#/spec/look/Fieldset.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const fieldsetRows = {
  Fieldset: { function: { written: fieldsetSpec }, look: { written: fieldsetLook } },
} as const satisfies RegistryRows;

type Own = typeof fieldsetRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
