import { focusTrapSpec } from "#/spec/FocusTrap.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const focusTrapRows = {
  FocusTrap: { function: { written: focusTrapSpec }, look: "draws none" },
  FocusTrapInitialFocus: { coveredBy: "FocusTrap" },
} as const satisfies RegistryRows;

type Own = typeof focusTrapRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
