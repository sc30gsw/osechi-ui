export const timePickerSectionId = "time-pickers";

export const timePickerNames = {
  live: "Meeting time",
  form: "Alarm",
  presets: "Lunch",
  duration: "Length",
  themed: "Themed picker",
  hours: "Hours",
  minutes: "Minutes",
  seconds: "Seconds",
  amPm: "Day period",
  clear: "Clear the time",
} as const;

export const timePickerFieldNames = {
  hoursInputLabel: timePickerNames.hours,
  minutesInputLabel: timePickerNames.minutes,
  secondsInputLabel: timePickerNames.seconds,
  amPmInputLabel: timePickerNames.amPm,
};

export const timePickerPresets = ["11:30", "12:00", "12:30", "13:00"] as const;

export const timePickerLimits = { min: "10:00", max: "18:00" } as const;

export const timePickerToggles = [
  "Use the 12-hour clock",
  "Ask for the seconds",
  "Open a dropdown",
  "Hold it to 10:00 to 18:00",
  "Turn the picker off",
  "Keep the time as it is",
  "Show the error",
] as const;

export const timePickerPortals = {
  live: "time-picker-live-portal",
  presets: "time-picker-presets-portal",
} as const;

export const timePickerChoicesSectionId = "time-picker-choices";

export const timePickerChoicesPortal = "time-picker-choices-portal";

export const timePickerChoices = {
  held: "Dropdown opened by a button",
  above: "Dropdown above the fields",
  wide: "Dropdown as wide as the fields",
  range: "Every hour and a half",
  groups: "Presets in groups",
  steps: "Steps of 3 hours and 15 minutes",
  labels: "Day periods in Japanese",
  paste: "Paste 18h45",
  empty: "Placeholders of its own",
  both: "Clear button and unit",
  unit: "Unit alone",
  digits: "Room for four digits",
  reached: "Fields that the app reaches",
  latestFirst: "Latest times first",
  controlled: "Set from outside",
  limited: "Open from 10:00 to 18:00",
} as const;

export const timePickerOpenButton = "Choose from a list";

export const timePickerBooking = {
  open: "Book a table",
  title: "Table",
  time: "Time of the table",
  closeButton: "Close the booking",
} as const;

export const timePickerListHeight = 120;

export const timePickerReach = {
  hours: "Go to the hours",
  minutes: "Go to the minutes",
  seconds: "Go to the seconds",
  amPm: "Go to the day period",
  said: "What the fields last told the app",
  entered: "entered",
  left: "left",
} as const;

export const timePickerActions = {
  noon: "Set it to noon",
  afternoon: "Make it the afternoon",
  open: "Leave the minutes open",
  minutes: "Go to its minutes",
  clear: "Empty it",
  value: "The time set from outside",
  none: "no whole time",
} as const;

export const timePickerHints = {
  hours: "The hour the shift starts",
  minutes: "The minute the shift starts",
  seconds: "Tens of seconds",
  amPm: "Before or after noon",
} as const;

export const timePickerPeriods = { am: "午前", pm: "午後" } as const;

export const timePickerGroups = [
  { label: "Morning", values: ["09:00", "10:00"] },
  { label: "Evening", values: ["18:00", "19:00"] },
] as const;
