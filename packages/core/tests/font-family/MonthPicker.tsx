import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { MonthPicker } = library;

const reads = {
  MonthPicker: [
    ["calendarHeaderLevel", theToken, byTestId("MonthPicker label")],
    ["presetButton", theToken, byTestId("MonthPicker preset")],
    ["monthsListControl", theToken, byTestId("MonthPicker control")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const monthPickerFontFamily: FontFamilySection = {
  markup: () => (
    <MonthPicker
      defaultDate="2026-01-15"
      presets={[{ label: "First", value: "2026-01-15" }]}
      attributes={{
        calendarHeaderLevel: { "data-testid": "MonthPicker label" },
        presetButton: { "data-testid": "MonthPicker preset" },
        monthsListControl: { "data-testid": "MonthPicker control" },
      }}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
