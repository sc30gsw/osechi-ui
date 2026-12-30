import { hiddenDatesInputSpec } from "#/spec/HiddenDatesInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const hiddenDatesInputRows = {
  HiddenDatesInput: { function: { written: hiddenDatesInputSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof hiddenDatesInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
