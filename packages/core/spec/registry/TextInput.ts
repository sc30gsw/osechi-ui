import { textInputLook } from "#/spec/look/TextInput.ts";
import { textInputSpec } from "#/spec/TextInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const textInputRows = {
  TextInput: { function: { written: textInputSpec }, look: { written: textInputLook } },
  InputBase: { coveredBy: "TextInput" },
} as const satisfies RegistryRows;

type Own = typeof textInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
