import { monthSpec } from "#/spec/Month.ts";
import { monthLook } from "#/spec/look/Month.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const monthRows = {
  Month: { function: { written: monthSpec }, look: { written: monthLook } },
} as const satisfies RegistryRows;

type Own = typeof monthRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
