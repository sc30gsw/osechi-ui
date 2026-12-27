export const radioSectionId = "radios";

export const radioNames = {
  group: "How to go",
  own: "Seat",
  held: "The plan of the app",
  cards: "City to visit",
} as const;

export const radioWays = ["By train", "By bus", "On foot"] as const;

export const radioSeats = ["Window", "Aisle"] as const;

export const radioCities = ["Tokyo", "Osaka", "Kyoto"] as const;

export const radioToggles = [
  "Refuse the choice",
  "Make it read-only",
  "Turn it off",
  "Show its error",
  "Put the labels at the left",
  "Outline it",
  "Enlarge it",
  "Take Osaka away",
] as const;
