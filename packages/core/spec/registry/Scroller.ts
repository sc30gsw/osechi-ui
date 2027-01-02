import { scrollerLook } from "#/spec/look/Scroller.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { scrollerSpec } from "#/spec/Scroller.ts";

export const scrollerRows = {
  Scroller: { function: { written: scrollerSpec }, look: { written: scrollerLook } },
} as const satisfies RegistryRows;

type Own = typeof scrollerRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
