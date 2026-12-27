import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";

const { LevelsGroup } = library;

const reads = {
  LevelsGroup: [["root", theApps, byTestId("LevelsGroup")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const levelsGroupFontFamily: FontFamilySection = {
  markup: () => <LevelsGroup data-testid="LevelsGroup">Levels</LevelsGroup>,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
