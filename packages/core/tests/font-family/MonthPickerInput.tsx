import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { MonthPickerInput } = library;

const reads = {
  MonthPickerInput: [["control", theToken, byTestId("MonthPickerInput")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const monthPickerInputFontFamily: FontFamilySection = {
  markup: () => <MonthPickerInput data-testid="MonthPickerInput" label="Start" />,
  reads,
  throughTheRoot: [
    {
      name: "MonthPickerInput",
      markup: (props) => <MonthPickerInput {...props} label="Start" />,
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
