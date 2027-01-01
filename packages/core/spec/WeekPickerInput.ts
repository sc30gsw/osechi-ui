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
  "weekPickerRoot",
] as const;

const reference = {
  props: [...pickerInputProps, "label", "error", "success", "required", "inputWrapperOrder"],
  parts: [],
  variables: ["--input-height"],
  exports: [],
} as const satisfies Reference;

export const weekPickerInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...(pickerInputEntries("WeekPickerInput", {
      one: "Mar 9, 2026 – Mar 15, 2026",
      several: "Mar 9, 2026 – Mar 15, 2026, May 18, 2026 – May 24, 2026",
      range: "Mar 9, 2026 – May 24, 2026",
    }) as FunctionSpec<typeof reference>["entries"]),
    ...entriesOverInputBase("WeekPickerInput", (area) => `WeekPickerInput.${area}`, { size: "sm" }),
    ...fieldEntries("WeekPickerInput", (area) => `WeekPickerInput.${area}`, "button", [
      ...pickerInputParts,
      ...partsOfThePicker,
    ]),
  ],
};
