import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { MonthLevel } = library;

const reads = {
  MonthLevel: [
    ["calendarHeaderLevel", theToken, byTestId("MonthLevel label")],
    ["day", theToken, byTestId("MonthLevel control")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const monthLevelFontFamily: FontFamilySection = {
  markup: () => (
    <MonthLevel
      month="2026-01-15"
      attributes={{
        calendarHeaderLevel: { "data-testid": "MonthLevel label" },
        day: { "data-testid": "MonthLevel control" },
      }}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
