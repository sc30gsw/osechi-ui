import { autocompleteLook } from "#/spec/look/Autocomplete.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { autocompleteSpec } from "#/spec/Autocomplete.ts";

export const autocompleteRows = {
  Autocomplete: { function: { written: autocompleteSpec }, look: { written: autocompleteLook } },
} as const satisfies RegistryRows;

type Own = typeof autocompleteRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
