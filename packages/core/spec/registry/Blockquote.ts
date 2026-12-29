import { blockquoteSpec } from "#/spec/Blockquote.ts";
import { blockquoteLook } from "#/spec/look/Blockquote.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const blockquoteRows = {
  Blockquote: { function: { written: blockquoteSpec }, look: { written: blockquoteLook } },
} as const satisfies RegistryRows;

type Own = typeof blockquoteRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
