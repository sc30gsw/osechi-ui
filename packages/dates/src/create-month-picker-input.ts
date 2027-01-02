import {
  type CreatePickerInputOptions,
  createPickerInput,
  type PickerInputController,
} from "#/src/internal-picker-input-controller.ts";

/** Holds the dropdown, the date and the level of a `MonthPickerInput`, as `createDatePickerInput` does for days. */
export function createMonthPickerInput(
  options: CreatePickerInputOptions = {},
): PickerInputController {
  return createPickerInput(options, { firstLevel: "year" });
}
