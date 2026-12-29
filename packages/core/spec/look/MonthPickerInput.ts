import { fixture } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { pickerInputLooks } from "#/spec/look/picker-input-looks.ts";

export const monthPickerInputLook: LookSpec = pickerInputLooks((given) =>
  fixture("MonthPickerInput", { "aria-label": "Start", ...given }),
);
