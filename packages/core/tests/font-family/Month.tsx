import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { Month } = library;

const reads = {
  Month: [
    ["weekNumber", theToken, byTestId("Week number")],
    ["day", theToken, byTestId("Day of the month")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const monthFontFamily: FontFamilySection = {
  markup: () => (
    <Month
      month="2026-01-15"
      withWeekNumbers
      attributes={{
        weekNumber: { "data-testid": "Week number" },
        day: { "data-testid": "Day of the month" },
      }}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
