import { ringProgressLook } from "#/spec/look/RingProgress.ts";
import { ringProgressSpec } from "#/spec/RingProgress.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const ringProgressRows = {
  RingProgress: { function: { written: ringProgressSpec }, look: { written: ringProgressLook } },
} as const satisfies RegistryRows;

type Own = typeof ringProgressRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
