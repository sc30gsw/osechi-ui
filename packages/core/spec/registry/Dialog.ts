import { dialogLook } from "#/spec/look/Dialog.ts";
import { dialogSpec } from "#/spec/Dialog.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const dialogRows = {
  Dialog: { function: { written: dialogSpec }, look: { written: dialogLook } },
} as const satisfies RegistryRows;

type Own = typeof dialogRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
