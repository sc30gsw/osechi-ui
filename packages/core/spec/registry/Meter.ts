import { meterLook } from "#/spec/look/Meter.ts";
import { meterSpec } from "#/spec/Meter.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const meterRows = {
  Meter: { function: { written: meterSpec }, look: { written: meterLook } },
} as const satisfies RegistryRows;

type Own = typeof meterRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
