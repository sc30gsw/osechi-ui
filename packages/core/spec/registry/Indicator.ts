import { indicatorSpec } from "#/spec/Indicator.ts";
import { indicatorLook } from "#/spec/look/Indicator.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const indicatorRows = {
  Indicator: { function: { written: indicatorSpec }, look: { written: indicatorLook } },
} as const satisfies RegistryRows;

type Own = typeof indicatorRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
