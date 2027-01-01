import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { QuarterPicker } = library;

const reads = {
  QuarterPicker: [
    ["calendarHeaderLevel", theToken, byTestId("QuarterPicker label")],
    ["presetButton", theToken, byTestId("QuarterPicker preset")],
    ["quartersListControl", theToken, byTestId("QuarterPicker control")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const quarterPickerFontFamily: FontFamilySection = {
  markup: () => (
    <QuarterPicker
      defaultDate="2026-01-15"
      presets={[{ label: "First", value: "2026-01-15" }]}
      attributes={{
        calendarHeaderLevel: { "data-testid": "QuarterPicker label" },
        presetButton: { "data-testid": "QuarterPicker preset" },
        quartersListControl: { "data-testid": "QuarterPicker control" },
      }}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
