import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { PickerInputBase } = library;

const reads = {
  PickerInputBase: [["control", theToken, byTestId("PickerInputBase")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const pickerInputBaseFontFamily: FontFamilySection = {
  markup: () => (
    <PickerInputBase
      type="default"
      value={null}
      dropdownOpened={false}
      onDropdownChange={() => undefined}
      data-testid="PickerInputBase"
      label="Start"
    />
  ),
  reads,
  throughTheRoot: [
    {
      name: "PickerInputBase",
      markup: (props) => (
        <PickerInputBase
          type="default"
          value={null}
          dropdownOpened={false}
          onDropdownChange={() => undefined}
          {...props}
          label="Start"
        />
      ),
      parts: [
        ["label", "label"],
        ["field", "button"],
      ],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
