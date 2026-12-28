import { iconButtonLook } from "#/spec/look/IconButton.ts";
import { iconButtonSpec } from "#/spec/IconButton.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const iconButtonRows = {
  IconButton: { function: { written: iconButtonSpec }, look: { written: iconButtonLook } },
  IconButtonGroup: { coveredBy: "IconButton" },
  IconButtonGroupSection: { coveredBy: "IconButton" },
} as const satisfies RegistryRows;

type Own = typeof iconButtonRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
