import { markLook } from "#/spec/look/Mark.ts";
import { markSpec } from "#/spec/Mark.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const markRows = {
  Mark: { function: { written: markSpec }, look: { written: markLook } },
} as const satisfies RegistryRows;

type Own = typeof markRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
