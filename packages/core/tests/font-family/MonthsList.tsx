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

const { MonthsList } = library;

const reads = {
  MonthsList: [
    ["root", theApps, byTestId("MonthsList")],
    ["control", theToken, inside("MonthsList", "button")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const monthsListFontFamily: FontFamilySection = {
  markup: () => <MonthsList year="2026-01-15" data-testid="MonthsList" />,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
