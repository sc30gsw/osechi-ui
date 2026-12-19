import { centerSpec } from "#/spec/Center.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const centerRows = {
  Center: { function: { written: centerSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof centerRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
