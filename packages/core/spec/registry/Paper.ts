import { paperLook } from "#/spec/look/Paper.ts";
import { paperSpec } from "#/spec/Paper.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const paperRows = {
  Paper: { function: { written: paperSpec }, look: { written: paperLook } },
} as const satisfies RegistryRows;

type Own = typeof paperRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
