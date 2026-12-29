import { fileInputLook } from "#/spec/look/FileInput.ts";
import { fileInputSpec } from "#/spec/FileInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const fileInputRows = {
  FileInput: { function: { written: fileInputSpec }, look: { written: fileInputLook } },
} as const satisfies RegistryRows;

type Own = typeof fileInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
