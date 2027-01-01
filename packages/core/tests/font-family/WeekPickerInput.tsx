import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { WeekPickerInput } = library;

const reads = {
  WeekPickerInput: [["control", theToken, byTestId("WeekPickerInput")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const weekPickerInputFontFamily: FontFamilySection = {
  markup: () => <WeekPickerInput data-testid="WeekPickerInput" label="Start" />,
  reads,
  throughTheRoot: [
    {
      name: "WeekPickerInput",
      markup: (props) => <WeekPickerInput {...props} label="Start" />,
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
