import type { FunctionSpec, Reference } from "#/spec/format.ts";
import { entriesOverInputBase, fieldEntries } from "#/spec/field-members.ts";
import {
  pickerInputEntries,
  pickerInputParts,
  pickerInputProps,
} from "#/spec/picker-input-members.ts";
import { headerParts, quartersListParts, yearsListParts } from "#/spec/picker-members.ts";

const partsOfThePicker = [
  ...headerParts.filter((part) => part !== "root"),
  ...yearsListParts,
  ...quartersListParts,
  "quarterPickerRoot",
] as const;

const reference = {
  props: [...pickerInputProps, "label", "error", "success", "required", "inputWrapperOrder"],
  parts: [],
  variables: ["--input-height"],
  exports: [],
} as const satisfies Reference;

export const quarterPickerInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...(pickerInputEntries("QuarterPickerInput", {
      one: "Q1 2026",
      several: "Q1 2026, Q2 2026",
      range: "Q1 2026 – Q2 2026",
    }) as FunctionSpec<typeof reference>["entries"]),
    ...entriesOverInputBase("QuarterPickerInput", (area) => `QuarterPickerInput.${area}`, {
      size: "sm",
    }),
    ...fieldEntries("QuarterPickerInput", (area) => `QuarterPickerInput.${area}`, "button", [
      ...pickerInputParts,
      ...partsOfThePicker,
    ]),
  ],
};
