import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { TimePicker } = library;

export const timePickerTouch: TouchCases = {
  "preset in the dropdown of a TimePicker": {
    view: () => (
      <TimePicker
        label="Start"
        withDropdown
        popoverProps={{ opened: true, withinPortal: false }}
        presets={["10:00"]}
      />
    ),
  },
  "chosen preset in the dropdown of a TimePicker": {
    view: () => (
      <TimePicker
        label="Start"
        defaultValue="10:00"
        withDropdown
        popoverProps={{ opened: true, withinPortal: false }}
        presets={["10:00"]}
      />
    ),
  },
};
