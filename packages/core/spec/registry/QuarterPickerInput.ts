import { quarterPickerInputSpec } from "#/spec/QuarterPickerInput.ts";
import { quarterPickerInputLook } from "#/spec/look/QuarterPickerInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const quarterPickerInputRows = {
  QuarterPickerInput: {
    function: { written: quarterPickerInputSpec },
    look: { written: quarterPickerInputLook },
  },
} as const satisfies RegistryRows;

type Own = typeof quarterPickerInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
