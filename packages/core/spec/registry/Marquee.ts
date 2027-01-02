import { marqueeLook } from "#/spec/look/Marquee.ts";
import { marqueeSpec } from "#/spec/Marquee.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const marqueeRows = {
  Marquee: { function: { written: marqueeSpec }, look: { written: marqueeLook } },
} as const satisfies RegistryRows;

type Own = typeof marqueeRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
