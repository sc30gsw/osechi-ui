import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  inside,
  library,
  type Read,
  theApps,
  theToken,
} from "#/tests/font-family.ts";

const { YearsList } = library;

const reads = {
  YearsList: [
    ["root", theApps, byTestId("YearsList")],
    ["control", theToken, inside("YearsList", "button")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const yearsListFontFamily: FontFamilySection = {
  markup: () => <YearsList decade="2026-01-15" data-testid="YearsList" />,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
