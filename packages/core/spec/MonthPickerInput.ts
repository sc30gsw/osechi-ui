import type { FunctionSpec, Reference } from "#/spec/format.ts";
import { entriesOverInputBase, fieldEntries } from "#/spec/field-members.ts";
import {
  pickerInputEntries,
  pickerInputParts,
  pickerInputProps,
} from "#/spec/picker-input-members.ts";
import { headerParts, monthsListParts, yearsListParts } from "#/spec/picker-members.ts";

const partsOfThePicker = [
  ...headerParts.filter((part) => part !== "root"),
  ...yearsListParts,
  ...monthsListParts,
  "monthPickerRoot",
] as const;

const reference = {
  props: [...pickerInputProps, "label", "error", "success", "required", "inputWrapperOrder"],
  parts: [],
  variables: ["--input-height"],
  exports: [],
} as const satisfies Reference;

export const monthPickerInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...(pickerInputEntries("MonthPickerInput", {
      one: "March 2026",
      several: "March 2026, May 2026",
      range: "March 2026 – May 2026",
    }) as FunctionSpec<typeof reference>["entries"]),
    ...entriesOverInputBase("MonthPickerInput", (area) => `MonthPickerInput.${area}`, {
      size: "sm",
    }),
    ...fieldEntries("MonthPickerInput", (area) => `MonthPickerInput.${area}`, "button", [
      ...pickerInputParts,
      ...partsOfThePicker,
    ]),
  ],
};
