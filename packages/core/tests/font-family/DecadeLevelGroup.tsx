import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { DecadeLevelGroup } = library;

const reads = {
  DecadeLevelGroup: [
    ["calendarHeaderLevel", theToken, byTestId("DecadeLevelGroup label")],
    ["yearsListControl", theToken, byTestId("DecadeLevelGroup control")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const decadeLevelGroupFontFamily: FontFamilySection = {
  markup: () => (
    <DecadeLevelGroup
      decade="2026-01-15"
      attributes={{
        calendarHeaderLevel: { "data-testid": "DecadeLevelGroup label" },
        yearsListControl: { "data-testid": "DecadeLevelGroup control" },
      }}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
