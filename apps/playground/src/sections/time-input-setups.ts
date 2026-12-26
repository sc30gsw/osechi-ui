export const timeInputSectionId = "time-inputs";

export const timeInputNames = {
  live: "Opening time",
  form: "Visit time",
  picked: "Closing time",
  themed: "Themed time",
} as const;

export const openPicker = "Choose the closing time";

export const timeInputLimits = { min: "10:00", max: "18:00" } as const;

export const timeInputToggles = [
  "Hold it to 10:00 or later",
  "Hold it to 18:00 or earlier",
  "Ask for the seconds",
  "Turn the input off",
  "Show the error",
  "Fill the input",
  "Enlarge the input",
] as const;
