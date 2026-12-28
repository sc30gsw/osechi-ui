export const radioSectionId = "radios";

export const radioNames = {
  group: "How to go",
  own: "Seat",
  held: "The plan of the app",
  cards: "City to visit",
  table: "Seat at a table",
  plain: "The mark alone",
} as const;

export const radioWays = ["By train", "By bus", "On foot"] as const;

export const radioSeats = ["Window", "Aisle"] as const;

export const radioCities = ["Tokyo", "Osaka", "Kyoto"] as const;

export const radioBerths = ["Upper berth", "Lower berth"] as const;

export const radioTitles = {
  table: "The root of a radio of its own",
  cards: "The root of the group of cards",
} as const;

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

export const radioLooks = [
  "Disable the seat and the mark",
  "Lock the seat",
  "Give the seat an error",
  "Keep the error off its circle",
  "Tick them",
  "Make the ticks yellow",
  "Square them",
  "Grow them",
  "Take the lines off the berths",
  "Clear the mark",
] as const;
