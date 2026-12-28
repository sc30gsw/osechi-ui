import {
  type CreatePickerInputOptions,
  createPickerInput,
  type PickerInputController,
} from "#/src/internal-picker-input-controller.ts";

/** Holds the dropdown, the date and the level of a `QuarterPickerInput`, as `createDatePickerInput` does for days. */
export function createQuarterPickerInput(
  options: CreatePickerInputOptions = {},
): PickerInputController {
  return createPickerInput(options, { firstLevel: "year" });
}
