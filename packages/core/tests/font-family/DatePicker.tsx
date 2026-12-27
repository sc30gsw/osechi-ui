import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { DatePicker } = library;

const reads = {
  DatePicker: [
    ["calendarHeaderLevel", theToken, byTestId("DatePicker label")],
    ["presetButton", theToken, byTestId("DatePicker preset")],
    ["day", theToken, byTestId("DatePicker control")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const datePickerFontFamily: FontFamilySection = {
  markup: () => (
    <DatePicker
      defaultDate="2026-01-15"
      presets={[{ label: "First", value: "2026-01-15" }]}
      attributes={{
        calendarHeaderLevel: { "data-testid": "DatePicker label" },
        presetButton: { "data-testid": "DatePicker preset" },
        day: { "data-testid": "DatePicker control" },
      }}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
