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
  "month",
  "monthThead",
  "weekdaysRow",
  "weekday",
  "monthTbody",
  "monthRow",
  "monthCell",
  "weekNumber",
  "weekControl",
  "day",
  ...monthsListParts,
  "datePickerRoot",
] as const;

const reference = {
  props: [...pickerInputProps, "label", "error", "success", "required", "inputWrapperOrder"],
  parts: [],
  variables: ["--input-height"],
  exports: [],
} as const satisfies Reference;

export const datePickerInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...(pickerInputEntries("DatePickerInput", {
      one: "March 14, 2026",
      several: "March 14, 2026, May 20, 2026",
      range: "March 14, 2026 – May 20, 2026",
    }) as FunctionSpec<typeof reference>["entries"]),
    ...entriesOverInputBase("DatePickerInput", (area) => `DatePickerInput.${area}`, { size: "sm" }),
    ...fieldEntries("DatePickerInput", (area) => `DatePickerInput.${area}`, "button", [
      ...pickerInputParts,
      ...partsOfThePicker,
    ]),
  ],
};
