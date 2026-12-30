import { fileButtonSpec } from "#/spec/FileButton.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const fileButtonRows = {
  FileButton: { function: { written: fileButtonSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof fileButtonRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
