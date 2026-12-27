import type { FunctionSpec, Reference } from "#/spec/format.ts";
import { entriesOverInputBase, fieldEntries } from "#/spec/field-members.ts";
import {
  pickerInputEntries,
  pickerInputParts,
  pickerInputProps,
} from "#/spec/picker-input-members.ts";
import { headerParts, yearsListParts } from "#/spec/picker-members.ts";

const partsOfThePicker = [
  ...headerParts.filter((part) => part !== "root"),
  ...yearsListParts,
  "yearPickerRoot",
] as const;

const reference = {
  props: [...pickerInputProps, "label", "error", "success", "required", "inputWrapperOrder"],
  parts: [],
  variables: ["--input-height"],
  exports: [],
} as const satisfies Reference;

export const yearPickerInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...(pickerInputEntries("YearPickerInput", {
      one: "2026",
      several: "2026, 2026",
      range: "2026 – 2026",
    }) as FunctionSpec<typeof reference>["entries"]),
    ...entriesOverInputBase("YearPickerInput", (area) => `YearPickerInput.${area}`, { size: "sm" }),
    ...fieldEntries("YearPickerInput", (area) => `YearPickerInput.${area}`, "button", [
      ...pickerInputParts,
      ...partsOfThePicker,
    ]),
  ],
};
