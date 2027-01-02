import { dateInputSpec } from "#/spec/DateInput.ts";
import { dateInputLook } from "#/spec/look/DateInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const dateInputRows = {
  DateInput: {
    function: { written: dateInputSpec },
    look: { written: dateInputLook },
  },
} as const satisfies RegistryRows;

type Own = typeof dateInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
