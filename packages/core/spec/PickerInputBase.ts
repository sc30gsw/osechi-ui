import type { FunctionSpec, Reference } from "#/spec/format.ts";
import { entriesOverInputBase, fieldEntries } from "#/spec/field-members.ts";
import { pickerInputParts } from "#/spec/picker-input-members.ts";

const reference = {
  props: ["label", "error", "success", "required", "inputWrapperOrder"],
  parts: [],
  variables: ["--input-height"],
  exports: [],
} as const satisfies Reference;

export const pickerInputBaseSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...entriesOverInputBase("PickerInputBase", (area) => `PickerInputBase.${area}`, { size: "sm" }),
    ...fieldEntries("PickerInputBase", (area) => `PickerInputBase.${area}`, "button", [
      ...pickerInputParts,
    ]),
  ],
};
