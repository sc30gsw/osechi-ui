import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { YearPicker } = library;

const reads = {
  YearPicker: [
    ["calendarHeaderLevel", theToken, byTestId("YearPicker label")],
    ["presetButton", theToken, byTestId("YearPicker preset")],
    ["yearsListControl", theToken, byTestId("YearPicker control")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const yearPickerFontFamily: FontFamilySection = {
  markup: () => (
    <YearPicker
      defaultDate="2026-01-15"
      presets={[{ label: "First", value: "2026-01-15" }]}
      attributes={{
        calendarHeaderLevel: { "data-testid": "YearPicker label" },
        presetButton: { "data-testid": "YearPicker preset" },
        yearsListControl: { "data-testid": "YearPicker control" },
      }}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
