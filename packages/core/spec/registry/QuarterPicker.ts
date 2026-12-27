import { quarterPickerSpec } from "#/spec/QuarterPicker.ts";
import { quarterPickerLook } from "#/spec/look/QuarterPicker.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const quarterPickerRows = {
  QuarterPicker: {
    function: { written: quarterPickerSpec },
    look: { written: quarterPickerLook },
  },
} as const satisfies RegistryRows;

type Own = typeof quarterPickerRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
