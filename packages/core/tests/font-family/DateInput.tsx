import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { DateInput } = library;

const reads = {
  DateInput: [["control", theToken, byTestId("DateInput")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const dateInputFontFamily: FontFamilySection = {
  markup: () => <DateInput data-testid="DateInput" label="Start" />,
  reads,
  throughTheRoot: [
    {
      name: "DateInput",
      markup: (props) => <DateInput {...props} label="Start" />,
      parts: [
        ["label", "label"],
        ["field", "input"],
      ],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
