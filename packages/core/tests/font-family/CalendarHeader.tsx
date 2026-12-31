import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { CalendarHeader } = library;

const reads = {
  CalendarHeader: [
    ["calendarHeaderControl", theToken, byTestId("Turn")],
    ["calendarHeaderLevel", theToken, byTestId("Level")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const calendarHeaderFontFamily: FontFamilySection = {
  markup: () => (
    <CalendarHeader
      label="March 2026"
      previousIcon="Back"
      withNext={false}
      attributes={{
        calendarHeaderControl: { "data-testid": "Turn" },
        calendarHeaderLevel: { "data-testid": "Level" },
      }}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
