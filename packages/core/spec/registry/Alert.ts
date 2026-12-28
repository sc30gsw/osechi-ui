import { alertLook } from "#/spec/look/Alert.ts";
import { alertSpec } from "#/spec/Alert.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const alertRows = {
  Alert: { function: { written: alertSpec }, look: { written: alertLook } },
} as const satisfies RegistryRows;

type Own = typeof alertRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
