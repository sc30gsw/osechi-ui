import { highlightSpec } from "#/spec/Highlight.ts";
import { highlightLook } from "#/spec/look/Highlight.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const highlightRows = {
  Highlight: { function: { written: highlightSpec }, look: { written: highlightLook } },
} as const satisfies RegistryRows;

type Own = typeof highlightRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
