export const selectSectionId = "selects";

export const selectNames = {
  live: "Arrival city",
  search: "Airport",
  form: "Meal",
} as const;

export const selectPortals = {
  live: "select-live-portal",
  search: "select-search-portal",
  form: "select-form-portal",
} as const;

export const selectToggles = [
  "Refuse the city",
  "Turn the field off",
  "Only show the city",
  "Let the city be cleared",
  "Keep the chosen city",
  "Tick at the end",
  "Show what is wrong",
  "Enlarge the field",
] as const;
