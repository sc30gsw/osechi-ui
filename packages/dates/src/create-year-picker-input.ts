import {
  type CreatePickerInputOptions,
  createPickerInput,
  type PickerInputController,
} from "#/src/internal-picker-input-controller.ts";

/** Holds the dropdown and the date of a `YearPickerInput`, as `createDatePickerInput` does for days. */
export function createYearPickerInput(
  options: CreatePickerInputOptions = {},
): PickerInputController {
  return createPickerInput(options, { firstLevel: "decade" });
}
