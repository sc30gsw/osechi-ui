export const chipSectionId = "chips";

export const chipNames = {
  seat: "Seat by the window",
  meals: "Meal on board",
  extras: "Things to bring",
  classes: "Class of the seat",
  held: "The plan of the railway",
} as const;

export const chipMeals = ["Rice box", "Noodle box", "Fruit box"] as const;

export const chipExtras = ["Umbrella", "Camera", "Map of the town"] as const;

export const chipClasses = ["Plain class", "Green class"] as const;

export const chipSides = ["Sea side", "Mountain side"] as const;

export const chipTitles = { seat: "The root of the seat chip" } as const;

export const chipLooks = [
  "Draw the chips with a line",
  "Draw the chips lightly",
  "Colour the chips olive",
  "Keep the olive text white",
  "Enlarge the chips",
  "Square the chips",
  "Mark the chips with a star",
  "Lock the seat chip",
  "Disable the seat chip",
  "Refuse the meal",
] as const;
