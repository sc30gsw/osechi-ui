import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { YearPickerInput } = library;

const reads = {
  YearPickerInput: [["control", theToken, byTestId("YearPickerInput")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const yearPickerInputFontFamily: FontFamilySection = {
  markup: () => <YearPickerInput data-testid="YearPickerInput" label="Start" />,
  reads,
  throughTheRoot: [
    {
      name: "YearPickerInput",
      markup: (props) => <YearPickerInput {...props} label="Start" />,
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
