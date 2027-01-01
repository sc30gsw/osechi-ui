import { fixture } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { pickerInputLooks } from "#/spec/look/picker-input-looks.ts";

export const weekPickerInputLook: LookSpec = pickerInputLooks((given) =>
  fixture("WeekPickerInput", { "aria-label": "Start", ...given }),
);
