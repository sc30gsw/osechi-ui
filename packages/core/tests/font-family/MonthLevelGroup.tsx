import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { MonthLevelGroup } = library;

const reads = {
  MonthLevelGroup: [
    ["calendarHeaderLevel", theToken, byTestId("MonthLevelGroup label")],
    ["day", theToken, byTestId("MonthLevelGroup control")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const monthLevelGroupFontFamily: FontFamilySection = {
  markup: () => (
    <MonthLevelGroup
      month="2026-01-15"
      attributes={{
        calendarHeaderLevel: { "data-testid": "MonthLevelGroup label" },
        day: { "data-testid": "MonthLevelGroup control" },
      }}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
