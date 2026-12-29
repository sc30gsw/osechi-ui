import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { TimePicker } = library;

const reads = {
  TimePicker: [["control", theToken, byTestId("TimePicker")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const timePickerFontFamily: FontFamilySection = {
  markup: () => <TimePicker data-testid="TimePicker" label="Start" />,
  reads,
  throughTheRoot: [
    {
      name: "TimePicker",
      markup: (props) => <TimePicker {...props} label="Start" />,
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
