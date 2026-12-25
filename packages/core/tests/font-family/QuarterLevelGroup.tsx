import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { QuarterLevelGroup } = library;

const reads = {
  QuarterLevelGroup: [
    ["calendarHeaderLevel", theToken, byTestId("QuarterLevelGroup label")],
    ["quartersListControl", theToken, byTestId("QuarterLevelGroup control")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const quarterLevelGroupFontFamily: FontFamilySection = {
  markup: () => (
    <QuarterLevelGroup
      year="2026-01-15"
      attributes={{
        calendarHeaderLevel: { "data-testid": "QuarterLevelGroup label" },
        quartersListControl: { "data-testid": "QuarterLevelGroup control" },
      }}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
