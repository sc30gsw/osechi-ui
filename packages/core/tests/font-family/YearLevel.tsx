import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { YearLevel } = library;

const reads = {
  YearLevel: [
    ["calendarHeaderLevel", theToken, byTestId("YearLevel label")],
    ["monthsListControl", theToken, byTestId("YearLevel control")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const yearLevelFontFamily: FontFamilySection = {
  markup: () => (
    <YearLevel
      year="2026-01-15"
      attributes={{
        calendarHeaderLevel: { "data-testid": "YearLevel label" },
        monthsListControl: { "data-testid": "YearLevel control" },
      }}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
