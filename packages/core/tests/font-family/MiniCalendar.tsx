import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
  theToken,
} from "#/tests/font-family.ts";

const { MiniCalendar } = library;

const reads = {
  MiniCalendar: [
    ["root", theApps, byTestId("MiniCalendar")],
    ["control", theToken, byTestId("Turn")],
    ["day", theToken, byTestId("A day")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const miniCalendarFontFamily: FontFamilySection = {
  markup: () => (
    <MiniCalendar
      date="2026-01-15"
      numberOfDays={1}
      data-testid="MiniCalendar"
      previousControlProps={{ children: "Back", "data-testid": "Turn" }}
      getDayProps={() => ({ "data-testid": "A day" })}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
