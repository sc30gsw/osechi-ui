import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { DecadeLevel } = library;

const reads = {
  DecadeLevel: [
    ["calendarHeaderLevel", theToken, byTestId("DecadeLevel label")],
    ["yearsListControl", theToken, byTestId("DecadeLevel control")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const decadeLevelFontFamily: FontFamilySection = {
  markup: () => (
    <DecadeLevel
      decade="2026-01-15"
      attributes={{
        calendarHeaderLevel: { "data-testid": "DecadeLevel label" },
        yearsListControl: { "data-testid": "DecadeLevel control" },
      }}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
