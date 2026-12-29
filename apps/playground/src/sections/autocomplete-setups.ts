export const autocompleteSectionId = "autocompletes";

export const autocompleteNames = {
  live: "Home town",
  store: "Street name",
  form: "Dish",
} as const;

export const autocompletePortals = {
  live: "autocomplete-live-portal",
  store: "autocomplete-store-portal",
  form: "autocomplete-form-portal",
} as const;

export const autocompleteToggles = [
  "Refuse the town",
  "Turn the town off",
  "Only show the town",
  "Let the town be cleared",
  "Mark the first town",
  "Show what is wrong with the town",
  "Enlarge the town",
  "Keep the streets shut on focus",
  "Find a street by its start",
  "Write the streets with a number",
] as const;

export const streets = ["Ume street", "Matsu street", "Take street"];
