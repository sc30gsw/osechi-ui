export const checkboxSectionId = "checkboxes";

export const checkboxNames = {
  live: "Send me the newsletter",
  own: "Remember this device",
  held: "The plan of the app",
  group: "Cities to visit",
  cards: "Extras",
} as const;

export const checkboxCities = ["Tokyo", "Osaka", "Kyoto"] as const;

export const checkboxExtras = ["Breakfast", "Airport bus"] as const;

export const checkboxToggles = [
  "Refuse the tick",
  "Tick it partly",
  "Make it read-only",
  "Turn it off",
  "Show its error",
  "Put its label at the left",
  "Outline it",
  "Enlarge it",
  "Take two cities at most",
] as const;
