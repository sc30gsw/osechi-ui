export const switchSectionId = "switches";

export const switchNames = {
  live: "Wi-Fi",
  own: "Dark sky",
  held: "The plan of the app",
  group: "Tell me about",
  night: "Night mode",
  hours: "Quiet hours",
} as const;

export const switchTopics = ["New dishes", "Orders", "Events"] as const;

export const switchHours = ["Morning", "Evening", "Weekend"] as const;

export const switchHoursSent = "switch-hours-sent";

export const switchTitles = {
  night: "The root of a switch of its own",
  hours: "The root of the group of hours",
} as const;

export const switchToggles = [
  "Refuse the change",
  "Make it read-only",
  "Turn it off",
  "Show its error",
  "Put its label at the left",
  "Put a dot in the thumb",
  "Colour it green",
  "Enlarge it",
  "Take two topics at most",
] as const;

export const switchLooks = [
  "Square its corners",
  "Put a tick in the thumb",
  "Colour it yellow",
  "Keep its text white",
  "Enlarge the hours",
  "Lock the hours",
  "Turn the hours off",
] as const;
