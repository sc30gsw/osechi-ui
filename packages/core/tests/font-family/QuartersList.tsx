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

const { QuartersList } = library;

const reads = {
  QuartersList: [
    ["root", theApps, byTestId("QuartersList")],
    ["control", theToken, inside("QuartersList", "button")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const quartersListFontFamily: FontFamilySection = {
  markup: () => <QuartersList year="2026-01-15" data-testid="QuartersList" />,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
