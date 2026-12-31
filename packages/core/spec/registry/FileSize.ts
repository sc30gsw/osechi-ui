import { fileSizeSpec } from "#/spec/FileSize.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const fileSizeRows = {
  FileSize: { function: { written: fileSizeSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof fileSizeRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
