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
