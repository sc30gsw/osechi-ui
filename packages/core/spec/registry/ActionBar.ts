import { actionBarSpec } from "#/spec/ActionBar.ts";
import { actionBarLook } from "#/spec/look/ActionBar.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const actionBarRows = {
  ActionBar: { function: { written: actionBarSpec }, look: { written: actionBarLook } },
  ActionBarCloseButton: { coveredBy: "ActionBar" },
  ActionBarDivider: { coveredBy: "ActionBar" },
} as const satisfies RegistryRows;

type Own = typeof actionBarRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
