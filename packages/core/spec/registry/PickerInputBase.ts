import { pickerInputBaseSpec } from "#/spec/PickerInputBase.ts";
import { pickerInputBaseLook } from "#/spec/look/PickerInputBase.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const pickerInputBaseRows = {
  PickerInputBase: {
    function: { written: pickerInputBaseSpec },
    look: { written: pickerInputBaseLook },
  },
} as const satisfies RegistryRows;

type Own = typeof pickerInputBaseRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
