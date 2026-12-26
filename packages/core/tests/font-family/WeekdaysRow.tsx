import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { WeekdaysRow } = library;

const reads = {
  WeekdaysRow: [["weekday", theToken, byTestId("Weekday")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const weekdaysRowFontFamily: FontFamilySection = {
  markup: () => (
    <table>
      <thead>
        <WeekdaysRow attributes={{ weekday: { "data-testid": "Weekday" } }} />
      </thead>
    </table>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
