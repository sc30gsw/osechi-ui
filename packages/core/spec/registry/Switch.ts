import { switchLook } from "#/spec/look/Switch.ts";
import { switchSpec } from "#/spec/Switch.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const switchRows = {
  Switch: { function: { written: switchSpec }, look: { written: switchLook } },
  SwitchGroup: { coveredBy: "Switch" },
} as const satisfies RegistryRows;

type Own = typeof switchRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
