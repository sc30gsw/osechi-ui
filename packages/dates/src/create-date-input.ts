import { dateInputOpening } from "#/src/internal-date-input-opening.ts";
import {
  type CreatePickerInputOptions,
  createPickerInput,
  type PickerInputController,
} from "#/src/internal-picker-input-controller.ts";

/** Holds the dropdown, the date and the level of a `DateInput`, so that an app can read and change them from outside. Give what it returns to the `controller` prop. */
export function createDateInput(options: CreatePickerInputOptions = {}): PickerInputController {
  return createPickerInput(options, dateInputOpening);
}
