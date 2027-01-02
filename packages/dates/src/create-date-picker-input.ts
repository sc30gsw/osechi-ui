import {
  type CreatePickerInputOptions,
  createPickerInput,
  type PickerInputController,
} from "#/src/internal-picker-input-controller.ts";

/**
 * Holds the dropdown, the date and the level of a `DatePickerInput`, so that an app can read and change them from outside. Give what it returns to the `controller` prop.
 *
 * ```tsx
 * const visit = createDatePickerInput();
 * return (
 *   <>
 *     <button onClick={visit.openDropdown}>Choose the day</button>
 *     <DatePickerInput controller={visit} />
 *   </>
 * );
 * ```
 */
export function createDatePickerInput(
  options: CreatePickerInputOptions = {},
): PickerInputController {
  return createPickerInput(options, { firstLevel: "month" });
}
