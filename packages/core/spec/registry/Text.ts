import { textLook } from "#/spec/look/Text.ts";
import { textSpec } from "#/spec/Text.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const textRows = {
  Text: { function: { written: textSpec }, look: { written: textLook } },
} as const satisfies RegistryRows;

type Own = typeof textRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
