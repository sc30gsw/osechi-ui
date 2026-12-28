import { daySpec } from "#/spec/Day.ts";
import { dayLook } from "#/spec/look/Day.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const dayRows = {
  Day: { function: { written: daySpec }, look: { written: dayLook } },
} as const satisfies RegistryRows;

type Own = typeof dayRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
