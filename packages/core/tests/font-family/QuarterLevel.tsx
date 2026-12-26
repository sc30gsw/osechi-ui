import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { QuarterLevel } = library;

const reads = {
  QuarterLevel: [
    ["calendarHeaderLevel", theToken, byTestId("QuarterLevel label")],
    ["quartersListControl", theToken, byTestId("QuarterLevel control")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const quarterLevelFontFamily: FontFamilySection = {
  markup: () => (
    <QuarterLevel
      year="2026-01-15"
      attributes={{
        calendarHeaderLevel: { "data-testid": "QuarterLevel label" },
        quartersListControl: { "data-testid": "QuarterLevel control" },
      }}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
