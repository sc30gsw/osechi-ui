import {
  type CreatePickerInputOptions,
  createPickerInput,
  type OpeningRules,
  type PickerInputController,
} from "#/src/internal-picker-input-controller.ts";

export const dateInputOpening = {
  firstLevel: "month",
  keepsThePage: true,
} as const satisfies OpeningRules;

/** Holds the dropdown, the date and the level of a `DateInput`, so that an app can read and change them from outside. Give what it returns to the `controller` prop. */
export function createDateInput(options: CreatePickerInputOptions = {}): PickerInputController {
  return createPickerInput(options, dateInputOpening);
}
