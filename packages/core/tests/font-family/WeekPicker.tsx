import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { WeekPicker } = library;

const reads = {
  WeekPicker: [
    ["calendarHeaderLevel", theToken, byTestId("WeekPicker label")],
    ["presetButton", theToken, byTestId("WeekPicker preset")],
    ["day", theToken, byTestId("WeekPicker control")],
    ["weekControl", theToken, byTestId("WeekPicker week")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const weekPickerFontFamily: FontFamilySection = {
  markup: () => (
    <WeekPicker
      defaultDate="2026-01-15"
      presets={[{ label: "First", value: "2026-01-15" }]}
      attributes={{
        calendarHeaderLevel: { "data-testid": "WeekPicker label" },
        presetButton: { "data-testid": "WeekPicker preset" },
        day: { "data-testid": "WeekPicker control" },
        weekControl: { "data-testid": "WeekPicker week" },
      }}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
