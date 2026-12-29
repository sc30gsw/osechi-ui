import { fixture } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { pickerInputLooks } from "#/spec/look/picker-input-looks.ts";

export const datePickerInputLook: LookSpec = pickerInputLooks((given) =>
  fixture("DatePickerInput", { "aria-label": "Start", ...given }),
);
