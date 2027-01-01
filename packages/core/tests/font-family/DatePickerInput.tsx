import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { DatePickerInput } = library;

const reads = {
  DatePickerInput: [["control", theToken, byTestId("DatePickerInput")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const datePickerInputFontFamily: FontFamilySection = {
  markup: () => <DatePickerInput data-testid="DatePickerInput" label="Start" />,
  reads,
  throughTheRoot: [
    {
      name: "DatePickerInput",
      markup: (props) => <DatePickerInput {...props} label="Start" />,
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
