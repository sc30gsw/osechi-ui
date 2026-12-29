import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { PickerControl } = library;

export const pickerControlTouch: TouchCases = {
  "month in a PickerControl": {
    view: () => <PickerControl>January</PickerControl>,
    checksOnly: "tap",
  },
};
