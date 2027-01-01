import { fixture } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { pickerInputLooks } from "#/spec/look/picker-input-looks.ts";

export const pickerInputBaseLook: LookSpec = pickerInputLooks((given) =>
  fixture("PickerInputBase", {
    "aria-label": "Start",
    type: "default",
    value: null,
    dropdownOpened: false,
    onDropdownChange: () => undefined,
    ...given,
  }),
);
