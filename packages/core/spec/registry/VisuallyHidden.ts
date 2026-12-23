import { visuallyHiddenSpec } from "#/spec/VisuallyHidden.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const visuallyHiddenRows = {
  VisuallyHidden: { function: { written: visuallyHiddenSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof visuallyHiddenRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
