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

const { TimeGrid } = library;

const reads = {
  TimeGrid: [
    ["root", theApps, byTestId("TimeGrid")],
    ["control", theToken, inside("TimeGrid", "button")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const timeGridFontFamily: FontFamilySection = {
  markup: () => <TimeGrid data={["10:00"]} data-testid="TimeGrid" />,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
