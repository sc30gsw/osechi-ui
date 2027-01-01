import { fixture } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { pickerInputLooks } from "#/spec/look/picker-input-looks.ts";

export const yearPickerInputLook: LookSpec = pickerInputLooks((given) =>
  fixture("YearPickerInput", { "aria-label": "Start", ...given }),
);
