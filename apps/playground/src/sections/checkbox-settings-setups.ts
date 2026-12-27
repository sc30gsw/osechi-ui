export const checkboxSettingsSectionId = "settings-of-a-checkbox";

export const checkboxSettingsNames = {
  terms: "I accept the terms of use",
  link: "terms of use",
  star: "Star this trip",
  card: "Travel insurance",
  indicator: "Status of the booking",
  group: "Meals",
  sent: "Meals sent",
} as const;

export const meals = ["Breakfast", "Lunch", "Dinner"] as const;

export const checkboxSettingsToggles = [
  "Show the error",
  "Hide the error's colours",
  "Give the box a frame",
  "Use a star",
  "Colour the mark",
  "Choose it partly",
  "Take its line away",
  "Mark the group as required",
  "Mark it with an asterisk",
  "Show the group's error",
  "Make the group read-only",
  "Part the values with a slash",
  "Turn the hidden field off",
] as const;
