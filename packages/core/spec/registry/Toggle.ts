import { toggleLook } from "#/spec/look/Toggle.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { toggleSpec } from "#/spec/Toggle.ts";

export const toggleRows = {
  Toggle: { function: { written: toggleSpec }, look: { written: toggleLook } },
} as const satisfies RegistryRows;

type Own = typeof toggleRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
