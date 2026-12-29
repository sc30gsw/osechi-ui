import type { DatePickerProps } from "@osechi/dates";

export const datePickersSectionId = "pickers-of-days-months-and-years";

export const pickerNames = {
  day: "A picker of one day",
  days: "A picker of several days",
  stay: "A picker of a stay, with ready ranges",
  held: "A picker whose day the app holds",
  month: "A picker of months from and to",
  monthOfAnyYear: "A picker of a month that shows the years first",
  year: "A picker of one year",
  own: "A picker with the look of the app",
} as const;

export const pickedNames = {
  day: "The day picked",
  days: "The days picked",
  stay: "The stay picked",
  held: "What the held picker asked for",
  month: "The months picked",
  monthOfAnyYear: "The month picked, from the years",
  year: "The year picked",
  own: "The day picked in the look of the app",
} as const satisfies Readonly<Record<keyof typeof pickerNames, string>>;

export const pickersFrom = { defaultDate: "2026-03-14" } as const;

export const singleSetting = "One day alone is a stay";
export const deselectSetting = "A second press takes the day back";

export const stayPresets: NonNullable<DatePickerProps<"range">["presets"]> = [
  { label: "This weekend", value: ["2026-03-14", "2026-03-15"] },
  { label: "Golden week", value: ["2026-04-29", "2026-05-05"] },
  { label: "Any time", value: [null, null] },
];
