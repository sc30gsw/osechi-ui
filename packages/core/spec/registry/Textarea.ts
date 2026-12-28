import { textareaLook } from "#/spec/look/Textarea.ts";
import { textareaSpec } from "#/spec/Textarea.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const textareaRows = {
  Textarea: { function: { written: textareaSpec }, look: { written: textareaLook } },
} as const satisfies RegistryRows;

type Own = typeof textareaRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
