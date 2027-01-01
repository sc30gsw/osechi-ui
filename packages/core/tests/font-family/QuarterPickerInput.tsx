import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { QuarterPickerInput } = library;

const reads = {
  QuarterPickerInput: [["control", theToken, byTestId("QuarterPickerInput")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const quarterPickerInputFontFamily: FontFamilySection = {
  markup: () => <QuarterPickerInput data-testid="QuarterPickerInput" label="Start" />,
  reads,
  throughTheRoot: [
    {
      name: "QuarterPickerInput",
      markup: (props) => <QuarterPickerInput {...props} label="Start" />,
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
