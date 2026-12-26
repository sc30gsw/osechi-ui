import type { LibraryExports } from "#/scripts/library-exports.ts";

export const timePickerDefaults = {
  TimePicker: {
    type: '"time"',
    format: '"24h"',
    hoursStep: "1",
    minutesStep: "1",
    secondsStep: "1",
    clearSectionMode: '"both"',
    maxDropdownContentHeight: "200",
    hoursPlaceholder: '"--"',
    minutesPlaceholder: '"--"',
    secondsPlaceholder: '"--"',
    minHoursDigits: "2",
  },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
