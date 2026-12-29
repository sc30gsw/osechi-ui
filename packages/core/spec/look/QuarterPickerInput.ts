import { fixture } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { pickerInputLooks } from "#/spec/look/picker-input-looks.ts";

export const quarterPickerInputLook: LookSpec = pickerInputLooks((given) =>
  fixture("QuarterPickerInput", { "aria-label": "Start", ...given }),
);
