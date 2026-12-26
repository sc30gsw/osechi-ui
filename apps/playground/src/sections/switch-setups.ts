export const switchSectionId = "switches";

export const switchNames = {
  live: "Wi-Fi",
  own: "Dark sky",
  held: "The plan of the app",
  group: "Tell me about",
} as const;

export const switchTopics = ["New dishes", "Orders", "Events"] as const;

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
