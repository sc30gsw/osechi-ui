import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { SegmentedControl } = library;

export const segmentedControlTouch: TouchCases = {
  "segment of a SegmentedControl": {
    view: () => <SegmentedControl aria-label="View" data={["Day", "Week"]} />,
    drawn: ".osechi-SegmentedControl-control:not([data-active]) > label",
    pressable: ".osechi-SegmentedControl-control:not([data-active])",
    checksOnly: "look",
  },
};
