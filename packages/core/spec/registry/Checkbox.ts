import { checkboxLook } from "#/spec/look/Checkbox.ts";
import { checkboxSpec } from "#/spec/Checkbox.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const checkboxRows = {
  CheckIcon: { coveredBy: "Checkbox" },
  Checkbox: { function: { written: checkboxSpec }, look: { written: checkboxLook } },
  CheckboxCard: { coveredBy: "Checkbox" },
  CheckboxGroup: { coveredBy: "Checkbox" },
  CheckboxIndicator: { coveredBy: "Checkbox" },
} as const satisfies RegistryRows;

type Own = typeof checkboxRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
