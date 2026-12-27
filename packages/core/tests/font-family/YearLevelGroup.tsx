import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { YearLevelGroup } = library;

const reads = {
  YearLevelGroup: [
    ["calendarHeaderLevel", theToken, byTestId("YearLevelGroup label")],
    ["monthsListControl", theToken, byTestId("YearLevelGroup control")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const yearLevelGroupFontFamily: FontFamilySection = {
  markup: () => (
    <YearLevelGroup
      year="2026-01-15"
      attributes={{
        calendarHeaderLevel: { "data-testid": "YearLevelGroup label" },
        monthsListControl: { "data-testid": "YearLevelGroup control" },
      }}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
