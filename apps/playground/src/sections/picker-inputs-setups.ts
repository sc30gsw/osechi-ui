import type { DatePickerInputProps, DateFormatter } from "@osechi/dates";

export const pickerInputsSectionId = "inputs-of-dates";
export const pickerInputsPortalId = "picker-inputs-portal";
export const pickerInputsFormId = "picker-inputs-form";

export const pickerInputNames = {
  visit: "Visit",
  stay: "Stay",
  days: "Days off",
  week: "Week of the trip",
  month: "Month of the bill",
  quarter: "Quarter of the plan",
  year: "Year of the wine",
  delivery: "Delivery",
} as const;

export const pickerInputActions = {
  openVisit: "Open the visit",
  openWeek: "Open the week",
  toggleMonth: "Open or close the month",
  openQuarter: "Open the quarter",
  nextYears: "Open the years ten years on",
  send: "Send the dates",
  clear: "Empty it",
} as const;

export const pickerInputSettings = {
  isModal: "Open the days off over the page",
  waits: "Take the days off with the button only",
  sorts: "Put the days off in order",
  closes: "Close the stay once it is picked",
  readOnly: "Keep the visit as it is",
  clearSectionMode: "Right side of the visit",
  longWeek: "Write the week in full",
} as const;

export const toldName = "What the picker inputs told the app";
export const lastClosedName = "The dropdown that closed last";

export const inMarch = { defaultDate: "2026-03-14" } as const;

export const stayRanges: NonNullable<DatePickerInputProps<"range">["presets"]> = [
  { label: "This weekend", value: ["2026-03-14", "2026-03-15"] },
  { label: "Golden week", value: ["2026-04-29", "2026-05-05"] },
];

export const inFull: DateFormatter = ({ date }) =>
  typeof date === "string" ? `The week from ${date}` : "";

export const deliveryTimes = [
  { value: "2026-03-14 09:00:00", text: "Saturday morning" },
  { value: "2026-03-14 18:00:00", text: "Saturday evening" },
  { value: "2026-03-16 09:00:00", text: "Monday morning" },
] as const;
