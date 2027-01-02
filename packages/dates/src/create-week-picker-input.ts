import {
  type CreatePickerInputOptions,
  createPickerInput,
  type PickerInputController,
} from "#/src/internal-picker-input-controller.ts";

/** Holds the dropdown, the date and the level of a `WeekPickerInput`, as `createDatePickerInput` does for days. */
export function createWeekPickerInput(
  options: CreatePickerInputOptions = {},
): PickerInputController {
  return createPickerInput(options, { firstLevel: "month" });
}
