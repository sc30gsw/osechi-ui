import type { PickerControlProps } from "@osechi/dates";

export const pickerControlSectionId = "one-month-to-pick";

export const pickerControlNames = {
  chosen: "March",
  own: "August",
  tried: "October",
  rightToLeft: "Months from right to left",
  settings: "One month under each setting",
} as const;

export const pickerControlSettings: readonly {
  readonly name: string;
  readonly given: Partial<PickerControlProps>;
  readonly changes: string;
}[] = [
  { name: "selected", given: { selected: true }, changes: "background-color" },
  { name: "inRange", given: { inRange: true }, changes: "background-color" },
  {
    name: "firstInRange",
    given: { inRange: true, firstInRange: true },
    changes: "border-top-right-radius",
  },
  {
    name: "lastInRange",
    given: { inRange: true, lastInRange: true },
    changes: "border-top-left-radius",
  },
  { name: "disabled", given: { disabled: true }, changes: "opacity" },
  { name: "size lg", given: { size: "lg" }, changes: "height" },
  { name: "fullWidth", given: { fullWidth: true }, changes: "width" },
];
