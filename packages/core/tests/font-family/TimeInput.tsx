import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { TimeInput } = library;

const reads = {
  TimeInput: [["control", theToken, byTestId("TimeInput")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const timeInputFontFamily: FontFamilySection = {
  markup: () => <TimeInput data-testid="TimeInput" label="Start" />,
  reads,
  throughTheRoot: [
    {
      name: "TimeInput",
      markup: (props) => <TimeInput {...props} label="Start" />,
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
