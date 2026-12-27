import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { Calendar } = library;

const reads = {
  Calendar: [
    ["calendarHeaderLevel", theToken, byTestId("Calendar label")],
    ["day", theToken, byTestId("Calendar control")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const calendarFontFamily: FontFamilySection = {
  markup: () => (
    <Calendar
      defaultDate="2026-01-15"
      attributes={{
        calendarHeaderLevel: { "data-testid": "Calendar label" },
        day: { "data-testid": "Calendar control" },
      }}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
