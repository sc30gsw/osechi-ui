import { tagsInputLook } from "#/spec/look/TagsInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { tagsInputSpec } from "#/spec/TagsInput.ts";

export const tagsInputRows = {
  TagsInput: { function: { written: tagsInputSpec }, look: { written: tagsInputLook } },
} as const satisfies RegistryRows;

type Own = typeof tagsInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
